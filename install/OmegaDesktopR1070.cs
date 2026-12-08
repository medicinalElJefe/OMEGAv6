using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Globalization;
using System.Security.Cryptography;
using System.IO;
using System.Net;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;

namespace OmegaDesktop {
    // No new executor: all jobs, path guards, proof and persistence belong to R881.
    internal sealed class HubClient {
        private readonly string token;
        private readonly JavaScriptSerializer json = new JavaScriptSerializer { MaxJsonLength = 8388608, RecursionLimit = 128 };
        internal HubClient(string root) {
            string file = Path.Combine(root, ".omega", "hub-r881.token");
            if (!File.Exists(file) || new FileInfo(file).Length > 512) throw new InvalidOperationException("Private Hub token missing or invalid.");
            token = File.ReadAllText(file).Trim();
            if (!Regex.IsMatch(token, "^[A-Za-z0-9_-]{32,256}$")) throw new InvalidOperationException("Private Hub token invalid.");
        }
        internal static Dictionary<string,object> Obj(object x) {
            var d = x as Dictionary<string,object>;
            if (d == null) throw new InvalidOperationException("Expected JSON object.");
            return d;
        }
        internal static string S(Dictionary<string,object> d, string key) {
            object v; return d.TryGetValue(key, out v) && v != null ? Convert.ToString(v) : "";
        }
        internal static bool False(Dictionary<string,object> d, string key) {
            object v; return d.TryGetValue(key, out v) && v is bool && !(bool)v;
        }
        internal static bool Hex(string id, int length) { return id != null && id.Length == length && Regex.IsMatch(id,"^[a-f0-9]+$"); }
        internal string Encode(object value) { lock(json)return json.Serialize(value); }
        internal Dictionary<string,object> Decode(string value) { lock(json)return Obj(json.DeserializeObject(value)); }
        internal Dictionary<string,object> Request(string path, object body = null) {
            if (!path.StartsWith("/api/hub/",StringComparison.Ordinal) || path.Contains("..")) throw new InvalidOperationException("Invalid local route.");
            var req = (HttpWebRequest)WebRequest.Create("http://127.0.0.1:8765" + path);
            req.Proxy = null; req.AllowAutoRedirect = false; req.Timeout = 10000; req.ReadWriteTimeout = 10000;
            req.Headers["X-Omega-Local-Token"] = token; req.Headers["Cache-Control"] = "no-cache";
            req.Accept = "application/json"; req.Method = body == null ? "GET" : "POST";
            if (body != null) {
                var bytes = Encoding.UTF8.GetBytes(Encode(body));
                if (bytes.Length > 65536) throw new InvalidOperationException("Request exceeds Hub bound.");
                req.ContentType = "application/json"; req.ContentLength = bytes.Length;
                using (var stream = req.GetRequestStream()) stream.Write(bytes,0,bytes.Length);
            }
            HttpWebResponse response;
            try { response = (HttpWebResponse)req.GetResponse(); }
            catch (WebException ex) { if (ex.Response == null) throw new InvalidOperationException("Local request interrupted; inspect history before resubmitting."); response = (HttpWebResponse)ex.Response; }
            using (response) {
                using (var data = new MemoryStream())
                using (var stream = response.GetResponseStream()) {
                    if (stream == null) throw new InvalidOperationException("Empty response.");
                    var buffer = new byte[8192]; int n;
                    while ((n = stream.Read(buffer,0,buffer.Length)) != 0) {
                        if (data.Length + n > 8388608) throw new InvalidOperationException("Response exceeds desktop bound.");
                        data.Write(buffer,0,n);
                    }
                    var result = Decode(Encoding.UTF8.GetString(data.ToArray()));
                    if ((int)response.StatusCode < 200 || (int)response.StatusCode >= 300)
                        throw new InvalidOperationException("Hub refused: " + S(result,"state") + " " + S(result,"reason"));
                    return result;
                }
            }
        }
        internal Dictionary<string,object> Status() {
            var d = Request("/api/hub/status");
            if (S(d,"schema") != "OMEGA_LOCAL_EDGE_HUB_R881" || !False(d,"physicalPcAccepted")) throw new InvalidOperationException("Unexpected Hub authority.");
            return d;
        }
        internal string[] Operations() {
            var d = Request("/api/hub/catalog");
            if (S(d,"schema") != "OMEGA_LOCAL_OPERATION_CATALOG_R1070" || !False(d,"physicalPcAccepted")) throw new InvalidOperationException("Unexpected operation catalog.");
            var list = d["operations"] as object[];
            if (list == null || list.Length == 0 || list.Length > 128) throw new InvalidOperationException("Operation catalog bound held.");
            var result = new List<string>();
            foreach(var value in list) {
                var name = value as string;
                if (name == null || !Regex.IsMatch(name,"^[A-Z0-9_]{1,80}$") || result.Contains(name)) throw new InvalidOperationException("Invalid operation identity.");
                result.Add(name);
            }
            return result.ToArray();
        }
        internal Dictionary<string,object> History(string cursor) {
            var d = Request("/api/hub/job-history" + (String.IsNullOrEmpty(cursor) ? "" : "?cursor=" + Uri.EscapeDataString(cursor)));
            var list = d["jobs"] as object[];
            if (S(d,"schema") != "OMEGA_JOB_HISTORY_SUMMARY_R1067" || list == null || list.Length > 50) throw new InvalidOperationException("Unexpected history response.");
            return d;
        }
        internal Dictionary<string,object> Detail(string id) {
            if (!Hex(id,32)) throw new InvalidOperationException("Exact job ID required.");
            var job = Obj(Request("/api/hub/jobs/" + id)["job"]);
            if (S(job,"id") != id) throw new InvalidOperationException("Job identity mismatch.");
            return job;
        }
        internal FieldFrame LoadFrame(string id) {
            var job=Detail(id);
            var req=(HttpWebRequest)WebRequest.Create("http://127.0.0.1:8765/api/hub/artifacts/csv/"+id);
            req.Proxy=null;req.AllowAutoRedirect=false;req.Timeout=15000;req.ReadWriteTimeout=15000;
            req.Headers["X-Omega-Local-Token"]=token;req.Accept="text/csv";
            using(var response=(HttpWebResponse)req.GetResponse()){
                if(response.StatusCode!=HttpStatusCode.OK||!response.ContentType.StartsWith("text/csv",StringComparison.OrdinalIgnoreCase))throw new InvalidOperationException("Verified CSV retrieval refused.");
                using(var stream=response.GetResponseStream())using(var data=new MemoryStream()){
                    byte[] buffer=new byte[8192];int n;
                    while((n=stream.Read(buffer,0,buffer.Length))!=0){if(data.Length+n>8388608)throw new InvalidOperationException("Verified CSV transport bound.");data.Write(buffer,0,n);}
                    return FieldFrame.Parse(data.ToArray(),job,response.Headers["X-Omega-Artifact-Sha256"]);
                }
            }
        }
        internal string[] Models() {
            var d=Request("/api/hub/models");
            var models=d["models"] as object[];
            if(S(d,"schema")!="OMEGA_LOCAL_MODELS_R899"||models==null||models.Length>256)throw new InvalidOperationException("Local model inventory held.");
            var output=new List<string>();foreach(var x in models){var m=x as string;if(m==null||!Regex.IsMatch(m,"^[A-Za-z0-9][A-Za-z0-9_.:/-]{0,127}$"))throw new InvalidOperationException("Invalid local model identity.");output.Add(m);}return output.ToArray();
        }
        internal string Submit(string op, string args, long delaySeconds=0, string eventName=null) {
            var payload=new Dictionary<string,object>{{"operation",op},{"args",Decode(args)}};
            if(delaySeconds>0)payload["scheduled_ms"]=(DateTime.UtcNow.Ticks-new DateTime(1970,1,1).Ticks)/10000+delaySeconds*1000;
            if(!String.IsNullOrEmpty(eventName))payload["event_name"]=eventName;
            var job = Obj(Request("/api/hub/jobs",payload)["job"]);
            string id = S(job,"id");
            if (!Hex(id,32)) throw new InvalidOperationException("Queue returned invalid ID; inspect history before resubmitting.");
            return id;
        }
    }

    // Native display model: the complete original verified CSV, not a 32-row preview.
    internal sealed class FieldFrame {
        internal readonly long[] Mass = new long[20736];
        internal readonly int[] Lanes = new int[20736];
        internal readonly Dictionary<int,List<KeyValuePair<int,long>>> Components = new Dictionary<int,List<KeyValuePair<int,long>>>();
        internal string Id, Sha, Path, StateSha;
        internal long Total, Max;
        internal int Rows, Active;
        internal static string Hash(byte[] bytes) {
            using(var hash=SHA256.Create())return BitConverter.ToString(hash.ComputeHash(bytes)).Replace("-","").ToLowerInvariant();
        }
        internal static FieldFrame Parse(byte[] bytes, Dictionary<string,object> job, string advertised) {
            var result=HubClient.Obj(job["result"]);var artifact=HubClient.Obj(result["artifact"]);var tensor=HubClient.Obj(result["tensor"]);
            var frame=new FieldFrame { Id=HubClient.S(job,"id"),Sha=HubClient.S(artifact,"sha256"),Path=HubClient.S(artifact,"path"),StateSha=HubClient.S(tensor,"fullStateSha256") };
            if(HubClient.S(job,"state")!="COMPLETED"||!HubClient.Hex(frame.Sha,64)||!HubClient.Hex(frame.StateSha,64)||advertised!=frame.Sha||Hash(bytes)!=frame.Sha||bytes.LongLength!=Convert.ToInt64(artifact["byteSize"])||bytes.Length>8388608)throw new InvalidOperationException("Original CSV byte proof held.");
            if(Convert.ToInt32(tensor["cellCount"])!=20736||Convert.ToInt32(tensor["lanesPerCell"])!=20736||!(bool)tensor["conservationExact"]||frame.StateSha!=HubClient.S(result,"canonicalFullStateSha256"))throw new InvalidOperationException("Checkpoint dimensions or conservation held.");
            string text=new UTF8Encoding(false,true).GetString(bytes);if(!text.StartsWith("cell,lane,mass\n",StringComparison.Ordinal)||!text.EndsWith("\n",StringComparison.Ordinal))throw new InvalidOperationException("CSV framing held.");
            var state=new StringBuilder();long prior=-1;var lines=text.Split('\n');
            for(int i=1;i<lines.Length-1;i++){
                var p=lines[i].Split(',');int c,l;long m;
                if(p.Length!=3||!Int32.TryParse(p[0],NumberStyles.None,CultureInfo.InvariantCulture,out c)||!Int32.TryParse(p[1],NumberStyles.None,CultureInfo.InvariantCulture,out l)||!Int64.TryParse(p[2],NumberStyles.None,CultureInfo.InvariantCulture,out m)||c<0||c>=20736||l<0||l>=20736||m<=0||m>1000000000000000L||p[0]!=c.ToString(CultureInfo.InvariantCulture)||p[1]!=l.ToString(CultureInfo.InvariantCulture)||p[2]!=m.ToString(CultureInfo.InvariantCulture)||(long)c*20736+l<=prior)throw new InvalidOperationException("Noncanonical checkpoint row held.");
                prior=(long)c*20736+l;
                checked { frame.Total+=m;frame.Mass[c]+=m;frame.Lanes[c]++;frame.Rows++; }
                List<KeyValuePair<int,long>> entries;
                if(!frame.Components.TryGetValue(c,out entries)){entries=new List<KeyValuePair<int,long>>();frame.Components.Add(c,entries);}
                entries.Add(new KeyValuePair<int,long>(l,m));
                if(frame.Rows>100000||frame.Total>1000000000000000L)throw new InvalidOperationException("Checkpoint bounds held.");
                state.Append(p[0]).Append(':').Append(p[1]).Append(':').Append(p[2]).Append('\n');
            }
            if(frame.Rows!=Convert.ToInt32(result["exportedRows"])||frame.Rows!=Convert.ToInt32(tensor["activeComponents"])||frame.Total!=Convert.ToInt64(tensor["totalMassAfter"])||frame.Total!=Convert.ToInt64(tensor["totalMassBefore"])||Hash(Encoding.ASCII.GetBytes(state.ToString()))!=frame.StateSha)throw new InvalidOperationException("Full state digest or mass mismatch.");
            foreach(long m in frame.Mass)if(m>0){frame.Active++;frame.Max=Math.Max(frame.Max,m);}
            if(frame.Active==0)throw new InvalidOperationException("Empty verified checkpoint.");
            return frame;
        }
    }

    // Exact R988/R989 coordinates embedded from the canonical JS source at build time.
    internal sealed class ShellGeometry {
        internal struct V {
            internal double X,Y,Z;
            internal V(double x,double y,double z){X=x;Y=y;Z=z;}
        }
        internal readonly V[] Points=new V[20736], From=new V[360], To=new V[360];
        internal double Radius;
        internal static ShellGeometry Load(){
            var output=new ShellGeometry();
            using(var stream=typeof(ShellGeometry).Assembly.GetManifestResourceStream("OMEGA.R988.R989.csv")){
                if(stream==null||stream.Length>4194304)throw new InvalidOperationException("Original shell geometry resource unavailable.");
                using(var reader=new StreamReader(stream,new UTF8Encoding(false,true))){
                    if(reader.ReadLine()!="OMEGA_R988_R989_NATIVE_GEOMETRY_V1")throw new InvalidOperationException("Shell geometry schema held.");
                    for(int i=0;i<20736;i++){
                        string line=reader.ReadLine();if(line==null)throw new InvalidOperationException("Shell address census incomplete.");
                        var fields=line.Split(',');if(fields.Length!=5||fields[0]!="P"||fields[1]!=i.ToString(CultureInfo.InvariantCulture))throw new InvalidOperationException("Shell address order held.");
                        V p=ReadV(fields,2);output.Points[i]=p;output.Radius=Math.Max(output.Radius,Math.Sqrt(p.X*p.X+p.Y*p.Y+p.Z*p.Z));
                    }
                    for(int i=0;i<360;i++){
                        string line=reader.ReadLine();if(line==null)throw new InvalidOperationException("Shell edge census incomplete.");
                        var fields=line.Split(',');if(fields.Length!=9||fields[0]!="E"||fields[1]!=(i/30+1).ToString(CultureInfo.InvariantCulture)||fields[2]!=(i%30).ToString(CultureInfo.InvariantCulture))throw new InvalidOperationException("Shell edge order held.");
                        output.From[i]=ReadV(fields,3);output.To[i]=ReadV(fields,6);
                        foreach(V p in new[]{output.From[i],output.To[i]})output.Radius=Math.Max(output.Radius,Math.Sqrt(p.X*p.X+p.Y*p.Y+p.Z*p.Z));
                    }
                    if(reader.ReadLine()!=null||output.Radius<=0)throw new InvalidOperationException("Shell geometry resource drift.");
                }
            }
            return output;
        }
        private static V ReadV(string[] fields,int offset){
            double[] n=new double[3];
            for(int i=0;i<3;i++)if(!Double.TryParse(fields[offset+i],NumberStyles.Float,CultureInfo.InvariantCulture,out n[i])||Double.IsNaN(n[i])||Double.IsInfinity(n[i])||Math.Abs(n[i])>1000)throw new InvalidOperationException("Shell point numeric bound held.");
            return new V(n[0],n[1],n[2]);
        }
    }
    internal sealed class FieldCanvas : Control {
        private FieldFrame frame;
        private Bitmap grid;
        private float zoom=1; private PointF offset; private Point drag; private bool dragging;
        private int cell=-1;
        private ShellGeometry shell;
        private bool shellView,rotating;
        private double yaw=.52,pitch=.32;
        private readonly PointF[] projected=new PointF[20736];
        private readonly double[] depth=new double[20736];
        private readonly int[] sortedAddresses=new int[20736];
        internal event Action<int> CellPicked;
        internal event Action<int> CellOpened;
        internal FieldCanvas() { DoubleBuffered=true; ResizeRedraw=true; BackColor=Color.FromArgb(8,16,24); Dock=DockStyle.Fill; TabStop=true; }
        internal void ShowFrame(FieldFrame next) {
            var image=new Bitmap(144,144);
            for(int i=0;i<20736;i++){
                long m=next.Mass[i];double a=m==0?0:Math.Log(1.0+m)/Math.Log(1.0+next.Max);
                image.SetPixel(i%144,i/144,m==0?Color.FromArgb(16,30,43):Color.FromArgb((int)(35+205*a),(int)(110+140*a),(int)(140+105*a)));
            }
            if(grid!=null)grid.Dispose();grid=image;frame=next;cell=-1;ResetView();
        }
        internal void ResetView(){zoom=1;offset=PointF.Empty;yaw=.52;pitch=.32;Invalidate();}
        internal void ToggleShell(){if(shell==null)shell=ShellGeometry.Load();shellView=!shellView;ResetView();}
        private PointF Project(ShellGeometry.V v, out double z){
            double a=Math.Cos(yaw),b=Math.Sin(yaw),c=Math.Cos(pitch),d=Math.Sin(pitch);
            double x=v.X*a+v.Z*b, q=-v.X*b+v.Z*a, y=v.Y*c-q*d;z=v.Y*d+q*c;
            double scale=Math.Max(1,Math.Min(Width-100,Height-100))*.46*zoom/shell.Radius;
            return new PointF((float)(Width*.5+offset.X+x*scale),(float)(Height*.5+offset.Y-y*scale));
        }
        private void PaintShell(Graphics g){
            for(int i=0;i<20736;i++){projected[i]=Project(shell.Points[i],out depth[i]);sortedAddresses[i]=i;}
            Array.Sort(depth,sortedAddresses);
            // Every address participates in the same original geometry, empty or occupied.
            using(var pen=new Pen(Color.FromArgb(44,103,120),1)){
                for(int i=0;i<360;i++){double a,b;g.DrawLine(pen,Project(shell.From[i],out a),Project(shell.To[i],out b));}
            }
            using(var empty=new SolidBrush(Color.FromArgb(36,68,82))){
                var brushes=new SolidBrush[32];
                try{
                    for(int i=0;i<32;i++)brushes[i]=new SolidBrush(Color.FromArgb(55+i*6,128+i*4,145+i*3));
                    foreach(int id in sortedAddresses){
                        var p=projected[id];long m=frame==null?0:frame.Mass[id];
                        if(m==0){g.FillRectangle(empty,p.X,p.Y,1,1);continue;}
                        double a=Math.Log(1.0+m)/Math.Log(1.0+frame.Max);
                        float size=(float)(2.5+5*a);g.FillEllipse(brushes[Math.Min(31,(int)(a*31))],p.X-size/2,p.Y-size/2,size,size);
                    }
                }finally{foreach(var brush in brushes)if(brush!=null)brush.Dispose();}
            }
            if(cell>=0)using(var pen=new Pen(Color.Gold,2)){var p=projected[cell];g.DrawEllipse(pen,p.X-7,p.Y-7,14,14);}
        }
        private RectangleF FieldRect(){float size=Math.Max(1,Math.Min(Width-100,Height-100))*zoom;return new RectangleF((Width-size)/2+offset.X,(Height-size)/2+offset.Y,size,size);}
        protected override void OnPaint(PaintEventArgs e){
            base.OnPaint(e);var g=e.Graphics;g.Clear(BackColor);g.SmoothingMode=SmoothingMode.AntiAlias;
            var rect=FieldRect();
            if(shellView){PaintShell(g);}
            else if(grid!=null){
                g.InterpolationMode=InterpolationMode.NearestNeighbor;g.PixelOffsetMode=PixelOffsetMode.Half;g.DrawImage(grid,rect);
                using(var pen=new Pen(Color.FromArgb(46,92,106),1))for(int i=0;i<=12;i++){float p=i*rect.Width/12;g.DrawLine(pen,rect.X+p,rect.Y,rect.X+p,rect.Bottom);g.DrawLine(pen,rect.X,rect.Y+p,rect.Right,rect.Y+p);}
                if(cell>=0)using(var pen=new Pen(Color.Gold,2)){float w=rect.Width/144;g.DrawRectangle(pen,rect.X+cell%144*w,rect.Y+cell/144*w,w,w);}
            }else{
                // Empty workspace deliberately has no invented mass or computation.
                using(var pen=new Pen(Color.FromArgb(28,54,69),1)){for(int i=0;i<=12;i++){float p=i*rect.Width/12;g.DrawLine(pen,rect.X+p,rect.Y,rect.X+p,rect.Bottom);g.DrawLine(pen,rect.X,rect.Y+p,rect.Right,rect.Y+p);}}
                using(var font=new Font("Segoe UI",18,FontStyle.Regular))using(var brush=new SolidBrush(Color.FromArgb(162,190,207)))using(var fmt=new StringFormat{Alignment=StringAlignment.Center,LineAlignment=StringAlignment.Center})g.DrawString("Create or open a verified field",font,brush,new RectangleF(0,0,Width,Height),fmt);
            }
            using(var brush=new SolidBrush(Color.FromArgb(160,192,205)))using(var font=new Font("Segoe UI",10)){
                g.DrawString(shellView?"R988 / R989  •  12 shells  •  20,736 addresses  •  360 edges":"12⁴  /  144 × 144  /  Cell-mass projection",font,brush,18,14);
                g.DrawString(shellView?"Wheel: zoom  •  Left drag: orbit  •  Right drag: pan  •  Click: address":"Wheel: zoom   •   Right drag: pan   •   Click: address   •   Double-click: all active lanes",font,brush,18,Height-28);
            }
        }
        protected override void OnMouseWheel(MouseEventArgs e){float old=zoom;zoom=Math.Max(0.5f,Math.Min(32f,zoom*(e.Delta>0?1.25f:0.8f)));float ratio=zoom/old;offset=new PointF(e.X-Width/2f-(e.X-Width/2f-offset.X)*ratio,e.Y-Height/2f-(e.Y-Height/2f-offset.Y)*ratio);Invalidate();}
        protected override void OnMouseDown(MouseEventArgs e){Focus();if(e.Button==MouseButtons.Right){drag=e.Location;dragging=true;Capture=true;return;}if(e.Button!=MouseButtons.Left)return;if(shellView){drag=e.Location;rotating=true;Capture=true;return;}if(frame==null)return;var r=FieldRect();if(!r.Contains(e.Location))return;int x=(int)((e.X-r.X)*144/r.Width),y=(int)((e.Y-r.Y)*144/r.Height);if(x<0||x>=144||y<0||y>=144)return;cell=y*144+x;Invalidate();if(CellPicked!=null)CellPicked(cell);}
        protected override void OnMouseDoubleClick(MouseEventArgs e){base.OnMouseDoubleClick(e);if(e.Button==MouseButtons.Left&&cell>=0&&CellOpened!=null)CellOpened(cell);}
        protected override void OnMouseMove(MouseEventArgs e){if(dragging){offset=new PointF(offset.X+e.X-drag.X,offset.Y+e.Y-drag.Y);drag=e.Location;Invalidate();}else if(rotating){yaw+=(e.X-drag.X)*.008;pitch+=(e.Y-drag.Y)*.008;drag=e.Location;Invalidate();}}
        protected override void OnMouseUp(MouseEventArgs e){if(rotating&&e.Button==MouseButtons.Left&&frame!=null){int nearest=-1;double best=49;for(int j=sortedAddresses.Length-1;j>=0;j--){int id=sortedAddresses[j];double dx=projected[id].X-e.X,dy=projected[id].Y-e.Y,q=dx*dx+dy*dy;if(q<best){best=q;nearest=id;}}if(nearest>=0){cell=nearest;Invalidate();if(CellPicked!=null)CellPicked(cell);}}dragging=false;rotating=false;Capture=false;}
        protected override void Dispose(bool disposing){if(disposing&&grid!=null)grid.Dispose();base.Dispose(disposing);}
    }

    internal sealed class OperationInputs {
        internal sealed class Field {
            internal string Name, Label, Kind, Default;
            internal bool Optional;
            internal Field(string name,string label,string kind,string initial="",bool optional=false){Name=name;Label=label;Kind=kind;Default=initial;Optional=optional;}
        }
        private static Field F(string key,string label,string kind,string initial="",bool optional=false){return new Field(key,label,kind,initial,optional);}
        private static Field[] Seed(bool export){
            var list=new List<Field>{F("cell","Cell address (0–20,735)","int","0"),F("lane","State lane (0–20,735)","int","0"),F("mass","Integer mass","int","1048576"),F("steps","Evolution steps (0–8)","int","4"),F("cell_axis","Cell base-12 axis (0–3)","int","0"),F("lane_axis","Lane base-12 axis (0–3)","int","1")};
            if(export)list.Add(F("destination","New checkpoint CSV","path","field-"+Guid.NewGuid().ToString("N")+".csv"));return list.ToArray();
        }
        private static Field[] Inference(bool atlas,bool chat){
            var list=new List<Field>{F("model","Installed Ollama model","model"),F("prompt","Prompt","multi"),F("num_predict","Generated token limit (1–512)","int","256")};
            if(atlas){list.Add(F("query_job_id","Completed original Atlas query ID","id"));list.Add(F("row_ids","One to five original row IDs","ids"));}
            if(chat)list.Add(F("previous_job_id","Completed conversation parent (optional)","id","",true));
            return list.ToArray();
        }
        internal static Field[] Describe(string op,string checkpoint){
            switch(op){
                case "HASH_TREE":return new[]{F("path","Approved relative directory","path",".")};
                case "CSV_STATS":case "VERIFY_LEDGER_SPLIT":case "VERIFY_LEDGER_SET":return new[]{F("source","Original relative source file","path")};
                case "COPY_ARTIFACT":return new[]{F("source","Original relative source file","path"),F("destination","New relative destination","path")};
                case "EXPORT_MANIFEST":return new[]{F("sources","Relative source files, one per line","paths"),F("destination","New manifest JSON","path","manifest-"+Guid.NewGuid().ToString("N")+".json")};
                case "LOCAL_INFER":return Inference(false,false);
                case "LOCAL_CHAT":return Inference(false,true);
                case "LOCAL_ATLAS_INFER":return Inference(true,false);
                case "SPHERE_TENSOR_STEP":return Seed(false);
                case "SPHERE_TENSOR_EXPORT":return Seed(true);
                case "SPHERE_TENSOR_VERIFY":case "SPHERE_TENSOR_AUDIT_LINEAGE":return new[]{F("export_job_id","Completed checkpoint ID","id",checkpoint)};
                case "SPHERE_TENSOR_CONTINUE":return new[]{F("export_job_id","Completed checkpoint ID","id",checkpoint),F("destination","New checkpoint CSV","path","field-"+Guid.NewGuid().ToString("N")+".csv"),F("steps","Additional steps (1–8)","int","1"),F("cell_axis","Cell axis","int","0"),F("lane_axis","Lane axis","int","1")};
                case "SPHERE_TENSOR_RENDER":return new[]{F("export_job_id","Completed checkpoint ID","id",checkpoint),F("destination","New SVG","path","field-"+Guid.NewGuid().ToString("N")+".svg")};
                case "SPHERE_CUDA_PROJECTION_VERIFY":return new[]{F("render_job_id","Completed R907 render ID","id")};
                case "SPHERE_ATLAS_OUTPUT_REPLAY":return new[]{F("source","Original Atlas transfer JSON","path"),F("expected_sha256","Exact original file SHA-256","sha")};
                case "SPHERE_ATLAS_TENSOR_EXPORT":return new[]{F("source_job_id","Completed Atlas output replay ID","id"),F("destination","New checkpoint CSV","path","field-"+Guid.NewGuid().ToString("N")+".csv")};
                case "SPHERE_V35_TENSOR_EXPORT":return new[]{F("query_job_id","Completed original query ID","id"),F("row_ids","One to 25 original row IDs","ids"),F("mass_per_row","Mass per record","int","1048576"),F("steps","Evolution steps (0–8)","int","4"),F("destination","New checkpoint CSV","path","field-"+Guid.NewGuid().ToString("N")+".csv")};
                case "HISTORICAL_ZIP_AUDIT":return new[]{F("source","Original ZIP under approved root","path"),F("expected_sha256","Optional exact SHA-256","sha","",true)};
                case "HISTORICAL_RELEASE_SET_AUDIT":return new[]{F("manifest","Original release source-index JSON","path","audit/omega-drive-historical-archive-source-index-r936.json"),F("archive_folder","Relative ZIP folder","path","."),F("release","Release ID","text","B053")};
                case "HISTORICAL_V35_ATLAS_QUERY":return new[]{F("source","Original SQLite","path","data/v35/psc_finished_atlas.sqlite"),F("term","Literal search terms","text","water",true),F("domain","Original domain filter","text","",true),F("gate","Original gate filter","gate","",true),F("cursor","Original row cursor","int","0"),F("limit","Rows (1–25)","int","25")};
                case "HISTORICAL_V35_CENSUS":return new[]{F("source","Original SQLite","path","data/v35/psc_finished_atlas.sqlite")};
                case "HISTORICAL_V35_ATLAS_PREPARE":return new[]{F("source","Original V35 part 18 ZIP or V61 manifest","path","OMEGA_COMPLETE_SYSTEM/delivery_runtime/LARGE_FILE_REASSEMBLY_MANIFEST.json"),F("destination","New SQLite destination","path","data/v35/psc_finished_atlas.sqlite")};
                case "HISTORICAL_B043_RECONSTRUCT":return new[]{F("manifest","Original B043 partition manifest","path","OMEGA_B043_PARTITION_MANIFEST.json"),F("archive_folder","29-wrapper directory","path","."),F("destination","New original B043 ZIP","path","OMEGA_B043_FULL_SYSTEM.zip")};
                case "HISTORICAL_B010_EXECUTE":return new[]{F("source","Pinned original B010 ZIP","path"),F("steps","Frames (1–12)","int","3"),F("view_mode","Original view mode","text","cinematic"),F("domain","Original domain","text","semantic"),F("scale","Original scale","text","surface"),F("color_profile","Original pigment","text","violet"),F("quality","Original quality","text","production")};
                case "HISTORICAL_DUPLEX24_CORRELATE":return new[]{F("manifest","Original release manifest","path"),F("archive_folder","Original ZIP folder","path",".")};
                case "CORRELATE_HISTORICAL_FIELD":return new[]{F("b010_job_id","Completed B010 execution","id"),F("tensor_job_id","Completed tensor computation","id"),F("duplex_job_id","Optional completed Duplex24","id","",true)};
                case "RESIDUAL_RESTORE":return new Field[0]; // Original R195 authority intentionally held.
                default:throw new InvalidOperationException("Unimplemented native operation contract: "+op);
            }
        }
        internal static Dictionary<string,object> Parse(string op,Field[] fields,Dictionary<string,string> values){
            var args=new Dictionary<string,object>();
            foreach(var field in fields){
                string v=values[field.Name].Trim();
                if(v.Length==0&&field.Optional){if(op=="HISTORICAL_V35_ATLAS_QUERY")args[field.Name]="";continue;}
                if(v.Length==0)throw new InvalidOperationException(field.Label+" is required.");
                if(field.Kind=="int"){long n;if(!Int64.TryParse(v,NumberStyles.None,CultureInfo.InvariantCulture,out n)||n<0||n>1000000000000000L)throw new InvalidOperationException(field.Label+" must be a bounded nonnegative integer.");args[field.Name]=n;}
                else if(field.Kind=="id"||field.Kind=="sha"){if(!HubClient.Hex(v,field.Kind=="id"?32:64))throw new InvalidOperationException(field.Label+" is not an exact identifier.");args[field.Name]=v;}
                else if(field.Kind=="ids"){var ids=new List<int>();foreach(var part in v.Split(',')){int id;if(!Int32.TryParse(part.Trim(),NumberStyles.None,CultureInfo.InvariantCulture,out id)||id<1||id>149679||ids.Contains(id))throw new InvalidOperationException("Invalid or duplicate original row ID.");ids.Add(id);}if(ids.Count>(op=="LOCAL_ATLAS_INFER"?5:25))throw new InvalidOperationException("Original row selection bound exceeded.");args[field.Name]=ids.ToArray();}
                else if(field.Kind=="paths"){var list=new List<string>();foreach(var line in v.Split(new[]{'\r','\n'},StringSplitOptions.RemoveEmptyEntries))if(line.Trim()!="")list.Add(Relative(line.Trim()));if(list.Count==0||list.Count>5000)throw new InvalidOperationException("Source list bound.");args[field.Name]=list.ToArray();}
                else if(field.Kind=="path")args[field.Name]=Relative(v);
                else {if(v.Length>8192)throw new InvalidOperationException(field.Label+" exceeds the input bound.");args[field.Name]=v;}
            }
            if(op=="SPHERE_TENSOR_STEP"||op=="SPHERE_TENSOR_EXPORT"){
                var seed=new Dictionary<string,object>();foreach(string key in new[]{"cell","lane","mass"}){seed[key]=args[key];args.Remove(key);}args["seeds"]=new[]{seed};
            }
            if(op=="HISTORICAL_B010_EXECUTE"){
                var axes=new Dictionary<string,object>();foreach(string key in new[]{"view_mode","domain","scale","color_profile","quality"}){axes[key]=args[key];args.Remove(key);}args["axes"]=axes;
            }
            return args;
        }
        private static string Relative(string v){
            if(v.StartsWith("/")||v.Contains("\\")||v.Contains(":")||Array.IndexOf(v.Split('/'),"..")>=0||v.Split('/')[0].Equals(".omega",StringComparison.OrdinalIgnoreCase)||v.IndexOf('\0')>=0)throw new InvalidOperationException("Only approved-root relative paths are allowed.");return v;
        }
    }
    internal sealed class Workspace : Form {
        private readonly HubClient hub;
        private readonly FieldCanvas canvas=new FieldCanvas();
        private readonly Label status=new Label(), metrics=new Label(), address=new Label();
        private readonly NumericUpDown seed=new NumericUpDown(), lane=new NumericUpDown(), mass=new NumericUpDown(), steps=new NumericUpDown();
        private readonly ToolStrip commands=new ToolStrip();
        private readonly Color background=Color.FromArgb(13,22,32), ink=Color.FromArgb(233,242,249), accent=Color.FromArgb(85,205,190);
        private FieldFrame current;
        private string atlasSource="data/v35/psc_finished_atlas.sqlite";
        private readonly Dictionary<long,long> seedComposition=new Dictionary<long,long>();
        private bool busy;
        internal Workspace(HubClient client,string approvedRoot) {
            hub=client;Text="OMEGA  |  Field Studio";MinimumSize=new Size(1000,700);Size=new Size(1420,900);StartPosition=FormStartPosition.CenterScreen;BackColor=background;ForeColor=ink;Font=new Font("Segoe UI",10);
            var root=new TableLayoutPanel{Dock=DockStyle.Fill,ColumnCount=1,RowCount=5,BackColor=background};
            root.RowStyles.Add(new RowStyle(SizeType.Absolute,56));root.RowStyles.Add(new RowStyle(SizeType.Absolute,46));root.RowStyles.Add(new RowStyle(SizeType.Absolute,42));root.RowStyles.Add(new RowStyle(SizeType.Percent,100));root.RowStyles.Add(new RowStyle(SizeType.Absolute,68));
            var heading=new Label{Text="OMEGA    /    FIELD STUDIO",ForeColor=ink,Font=new Font("Segoe UI",20),Dock=DockStyle.Fill,TextAlign=ContentAlignment.MiddleLeft,Padding=new Padding(20,0,0,0)};root.Controls.Add(heading,0,0);
            commands.Dock=DockStyle.Fill;commands.GripStyle=ToolStripGripStyle.Hidden;commands.BackColor=Color.FromArgb(26,43,56);commands.ForeColor=ink;commands.Font=new Font("Segoe UI",11);commands.Padding=new Padding(12,0,12,0);
            ActionButton("Create field",async()=>await Generate(false));
            ActionButton("Add seed",()=>{StageSeed();return Task.FromResult(0);});
            ActionButton("Clear seeds",()=>{seedComposition.Clear();status.Text="Staged seed composition cleared. Existing checkpoint unchanged.";return Task.FromResult(0);});
            ActionButton("Atlas → field",async()=>await Atlas());
            ActionButton("Local intelligence",async()=>await Intelligence());
            ActionButton("Continue",async()=>await Generate(true));
            ActionButton("Open checkpoint",async()=>await OpenHistory());
            ActionButton("Export verified SVG",async()=>await Render());
            ActionButton("12-shell / grid",()=>{try{canvas.ToggleShell();}catch(Exception ex){status.Text="HELD / "+ex.Message;}return Task.FromResult(0);});
            ActionButton("Fit view",()=>{canvas.ResetView();return Task.FromResult(0);});
            commands.Items.Add(new ToolStripSeparator());ActionButton("All operations…",async()=>await Advanced());root.Controls.Add(commands,0,1);
            var inputs=new FlowLayoutPanel{Dock=DockStyle.Fill,WrapContents=false,Padding=new Padding(15,4,0,0),BackColor=Color.FromArgb(19,31,42)};
            Number(inputs,"Cell",seed,0,20735,0,88);Number(inputs,"Lane",lane,0,20735,0,88);Number(inputs,"Mass",mass,1,1000000000000000M,1048576,165);Number(inputs,"Steps",steps,1,8,4,65);
            metrics.AutoSize=true;metrics.ForeColor=accent;metrics.Margin=new Padding(20,7,0,0);metrics.Text="No checkpoint loaded";inputs.Controls.Add(metrics);root.Controls.Add(inputs,0,2);
            canvas.CellPicked+=delegate(int id){if(current==null)return;seed.Value=id;address.Text="Cell "+id+"  /  digits "+(id%12)+" · "+((id/12)%12)+" · "+((id/144)%12)+" · "+(id/1728)+"  /  mass "+current.Mass[id].ToString("N0")+"  /  "+current.Lanes[id]+" active lanes";};canvas.CellOpened+=OpenLanes;root.Controls.Add(canvas,0,3);
            var footer=new TableLayoutPanel{Dock=DockStyle.Fill,RowCount=2,ColumnCount=1,Padding=new Padding(20,3,20,3)};footer.RowStyles.Add(new RowStyle(SizeType.Absolute,30));footer.RowStyles.Add(new RowStyle(SizeType.Percent,100));
            address.Dock=DockStyle.Fill;address.ForeColor=ink;address.Text="Approved project: "+approvedRoot;address.AutoEllipsis=true;footer.Controls.Add(address,0,0);
            status.Dock=DockStyle.Fill;status.ForeColor=accent;status.Text="Authenticating local Hub…";status.AutoEllipsis=true;footer.Controls.Add(status,0,1);root.Controls.Add(footer,0,4);Controls.Add(root);
            commands.Enabled=false;Shown+=async delegate{await Act(async delegate{await Task.Run(()=>hub.Status());status.Text="Local Hub authenticated • explicit operations only • no native GPU or Canon claim";});};
        }
        private void ActionButton(string name,Func<Task> action){var item=new ToolStripButton(name){ForeColor=ink,DisplayStyle=ToolStripItemDisplayStyle.Text,Margin=new Padding(4,3,4,3),Padding=new Padding(8,0,8,0)};item.Click+=async delegate{if(!busy)await action();};commands.Items.Add(item);}
        private void Number(FlowLayoutPanel host,string name,NumericUpDown n,decimal min,decimal max,decimal value,int width){host.Controls.Add(new Label{Text=name,ForeColor=ink,AutoSize=true,Margin=new Padding(5,8,4,0)});n.Minimum=min;n.Maximum=max;n.Value=value;n.Width=width;n.BackColor=background;n.ForeColor=ink;n.Margin=new Padding(0,2,10,0);host.Controls.Add(n);}
        private async Task Act(Func<Task> action){if(busy)return;busy=true;commands.Enabled=false;try{await action();}catch(Exception ex){if(!IsDisposed)status.Text="HELD / "+ex.Message;}finally{busy=false;if(!IsDisposed)commands.Enabled=true;}}
        private async Task<Dictionary<string,object>> WaitJob(string id){
            // Keep the UI observation window longer than the local model cold-load timeout.
            for(int i=0;i<480;i++){var job=await Task.Run(()=>hub.Detail(id));string state=HubClient.S(job,"state");if(state=="COMPLETED")return job;if(state=="HELD"||state=="FAILED"||state=="CANCELLED")throw new InvalidOperationException(id+" / "+state+" / "+HubClient.S(job,"error"));if(IsDisposed)throw new InvalidOperationException("Window closed; inspect existing job.");status.Text=state+" / "+id;await Task.Delay(500);}
            throw new InvalidOperationException("Job still pending: "+id+". Open history; do not resubmit automatically.");
        }
        private void Present(FieldFrame frame){if(IsDisposed)return;current=frame;canvas.ShowFrame(frame);metrics.Text=frame.Active.ToString("N0")+" cells  •  "+frame.Rows.ToString("N0")+" components  •  "+frame.Total.ToString("N0")+" mass";address.Text="Checkpoint "+frame.Id+"  /  "+frame.Path;status.Text="Full CSV SHA-256 and state SHA-256 matched • exact mass conservation • CPU display";}
        private void OpenLanes(int cell){
            if(current==null)return;List<KeyValuePair<int,long>> rows;
            if(!current.Components.TryGetValue(cell,out rows)){status.Text="Cell "+cell+" contains zero active state lanes.";return;}
            using(var form=new Form{Text="Cell "+cell+" / exact active lanes",Width=620,Height=650,StartPosition=FormStartPosition.CenterParent,BackColor=background,ForeColor=ink,Font=Font}){
                var list=new ListView{Dock=DockStyle.Fill,View=View.Details,FullRowSelect=true,BackColor=background,ForeColor=ink};
                list.Columns.Add("Lane",120);list.Columns.Add("Base-12 coordinates",220);list.Columns.Add("Conserved mass",180);
                list.BeginUpdate();foreach(var row in rows){int l=row.Key;var item=new ListViewItem(l.ToString());item.SubItems.Add((l%12)+" / "+((l/12)%12)+" / "+((l/144)%12)+" / "+(l/1728));item.SubItems.Add(row.Value.ToString("N0"));list.Items.Add(item);}list.EndUpdate();
                list.DoubleClick+=delegate{if(list.SelectedItems.Count==1){seed.Value=cell;lane.Value=Int32.Parse(list.SelectedItems[0].Text);form.Close();}};
                form.Controls.Add(list);form.ShowDialog(this);
            }
        }
        private void StageSeed(){
            long key=(long)seed.Value*20736+(long)lane.Value,weight=(long)mass.Value;
            if(!seedComposition.ContainsKey(key)&&seedComposition.Count>=128){status.Text="128-seed bound reached.";return;}
            long total=weight;foreach(var item in seedComposition)if(item.Key!=key)total+=item.Value;
            if(total>1000000000000000L){status.Text="Total seed mass exceeds the engine bound.";return;}
            seedComposition[key]=weight;status.Text=seedComposition.Count+" explicit seeds staged • "+total.ToString("N0")+" mass • Create field to execute.";
        }
        private async Task Generate(bool continuation){
            if(continuation&&current==null){status.Text="Open or create a verified checkpoint first.";return;}
            int count=(int)steps.Value;long weight=(long)mass.Value;
            long divisor=(long)Math.Pow(4,count);
            if(!continuation&&seedComposition.Count==0&&weight%divisor!=0){status.Text="Seed mass must be divisible by 4^steps.";return;}
            if(!continuation)foreach(var entry in seedComposition)if(entry.Value%divisor!=0){status.Text="Every staged seed mass must be divisible by 4^steps.";return;}
            string dest="omega-field-"+Guid.NewGuid().ToString("N")+".csv";
            string op=continuation?"SPHERE_TENSOR_CONTINUE":"SPHERE_TENSOR_EXPORT";
            var args=new Dictionary<string,object>{{"destination",dest},{"steps",count},{"cell_axis",0},{"lane_axis",1}};
            if(continuation)args["export_job_id"]=current.Id;
            else{
                var seeds=new List<Dictionary<string,object>>();
                if(seedComposition.Count==0)seeds.Add(new Dictionary<string,object>{{"cell",(int)seed.Value},{"lane",(int)lane.Value},{"mass",weight}});
                else{var keys=new List<long>(seedComposition.Keys);keys.Sort();foreach(long key in keys)seeds.Add(new Dictionary<string,object>{{"cell",(int)(key/20736)},{"lane",(int)(key%20736)},{"mass",seedComposition[key]}});}
                args["seeds"]=seeds;
            }
            if(MessageBox.Show(this,"Create a new verified checkpoint in the approved project?\n"+dest,"Explicit operation confirmation",MessageBoxButtons.OKCancel,MessageBoxIcon.Question)!=DialogResult.OK)return;
            await Act(async delegate{string id=await Task.Run(()=>hub.Submit(op,hub.Encode(args)));await WaitJob(id);Present(await Task.Run(()=>hub.LoadFrame(id)));});
        }
        private async Task Render(){
            if(current==null){status.Text="Open a checkpoint first.";return;}string dest="omega-projection-"+Guid.NewGuid().ToString("N")+".svg";
            string source=current.Id;
            await Act(async delegate{var id=await Task.Run(()=>hub.Submit("SPHERE_TENSOR_RENDER",hub.Encode(new Dictionary<string,object>{{"export_job_id",source},{"destination",dest}})));var job=await WaitJob(id);var artifact=HubClient.Obj(HubClient.Obj(job["result"])["artifact"]);status.Text="Verified SVG created / "+HubClient.S(artifact,"path")+" / "+HubClient.S(artifact,"sha256");});
        }
        private async Task Atlas(){
            await Act(async delegate{
                string chosenQuery=null;var chosenRows=new List<int>();
                using(var dlg=new Form{Text="OMEGA source Atlas / original 149,679 charted records",Width=1120,Height=720,StartPosition=FormStartPosition.CenterParent,BackColor=background,ForeColor=ink,Font=Font}){
                    var layout=new TableLayoutPanel{Dock=DockStyle.Fill,RowCount=4,ColumnCount=1,Padding=new Padding(12)};
                    layout.RowStyles.Add(new RowStyle(SizeType.Absolute,42));layout.RowStyles.Add(new RowStyle(SizeType.Absolute,45));layout.RowStyles.Add(new RowStyle(SizeType.Percent,100));layout.RowStyles.Add(new RowStyle(SizeType.Absolute,45));
                    var source=new TextBox{Text=atlasSource,Width=520};var manifest=new TextBox{Text="OMEGA_COMPLETE_SYSTEM/delivery_runtime/LARGE_FILE_REASSEMBLY_MANIFEST.json",Width=390};
                    var setup=new FlowLayoutPanel{Dock=DockStyle.Fill,WrapContents=false};setup.Controls.Add(new Label{Text="Original SQLite",AutoSize=true,Margin=new Padding(2,8,2,0)});setup.Controls.Add(source);var stage=new Button{Text="Stage original…",AutoSize=true};setup.Controls.Add(stage);layout.Controls.Add(setup,0,0);
                    var term=new TextBox{Text="water",Width=225,MaxLength=128};var gate=new ComboBox{DropDownStyle=ComboBoxStyle.DropDownList,Width=125};gate.Items.AddRange(new object[]{"","STAY","TURN","ESCALATE","ADMIT"});gate.SelectedIndex=0;
                    var search=new Button{Text="Search original",AutoSize=true};var next=new Button{Text="Next 25",AutoSize=true,Enabled=false};var info=new Label{Text="Search requires exact original SQLite.",AutoSize=true,MaximumSize=new Size(440,40),ForeColor=accent};
                    var queryBar=new FlowLayoutPanel{Dock=DockStyle.Fill,WrapContents=false};queryBar.Controls.AddRange(new Control[]{term,gate,search,next,info});layout.Controls.Add(queryBar,0,1);
                    var results=new ListView{Dock=DockStyle.Fill,View=View.Details,FullRowSelect=true,CheckBoxes=true,BackColor=background,ForeColor=ink};
                    results.Columns.Add("Row",90);results.Columns.Add("Domain",155);results.Columns.Add("Gate",100);results.Columns.Add("Source / sheet / original row",260);results.Columns.Add("Charted text preview",430);layout.Controls.Add(results,0,2);
                    var toField=new Button{Text="Create verified field from checked rows",AutoSize=true,Enabled=false};var footer=new FlowLayoutPanel{Dock=DockStyle.Fill};footer.Controls.Add(toField);footer.Controls.Add(new Label{Text="Identity mapping: row ID − 1 → cell/lane. Not semantic coordinates.",AutoSize=true,Margin=new Padding(10,8,0,0)});layout.Controls.Add(footer,0,3);dlg.Controls.Add(layout);
                    bool running=false;int cursor=0;string boundSource="",boundTerm="",boundGate="",queryId=null;
                    Func<int,Task> runQuery=async after=>{
                        if(running)return;running=true;search.Enabled=next.Enabled=stage.Enabled=toField.Enabled=false;results.Items.Clear();queryId=null;info.Text="Verifying original SQLite and querying...";
                        try{
                            if(after==0){boundSource=source.Text.Trim();boundTerm=term.Text.Trim();boundGate=Convert.ToString(gate.SelectedItem);}
                            var args=new Dictionary<string,object>{{"source",boundSource},{"term",boundTerm},{"gate",boundGate},{"domain",""},{"cursor",after},{"limit",25}};
                            string id=await Task.Run(()=>hub.Submit("HISTORICAL_V35_ATLAS_QUERY",hub.Encode(args)));var job=await WaitJob(id);
                            if(dlg.IsDisposed)return;var data=HubClient.Obj(job["result"]);
                            if(HubClient.S(data,"schema")!="OMEGA_V35_ORIGINAL_ATLAS_INDEXED_QUERY_R954"||!HubClient.Hex(HubClient.S(data,"sourceSha256"),64)||Convert.ToInt32(data["originalRows"])!=149679)throw new InvalidOperationException("Original atlas receipt required.");
                            var records=data["records"] as object[];if(records==null||records.Length>25)throw new InvalidOperationException("Atlas page bound held.");
                            foreach(var raw in records){var row=HubClient.Obj(raw);int rowId=Convert.ToInt32(row["rowId"]);if(rowId<1||rowId>149679)throw new InvalidOperationException("Atlas row identity held.");var item=new ListViewItem(rowId.ToString()){Tag=rowId};item.SubItems.Add(HubClient.S(row,"domain"));item.SubItems.Add(HubClient.S(row,"originalGate"));item.SubItems.Add(HubClient.S(row,"sourceFile")+" / "+HubClient.S(row,"sheet")+" / "+HubClient.S(row,"originalRow"));item.SubItems.Add(HubClient.S(row,"sourceTextPreview"));results.Items.Add(item);}
                            atlasSource=boundSource;queryId=id;cursor=records.Length==0?0:Convert.ToInt32(data["nextCursor"]);next.Enabled=records.Length>0&&(bool)data["hasMore"];toField.Enabled=records.Length>0;info.Text=records.Length+" rows / exact original source proof";
                        }catch(Exception ex){if(!dlg.IsDisposed)info.Text="HELD / "+ex.Message;}
                        finally{running=false;if(!dlg.IsDisposed){search.Enabled=stage.Enabled=true;}}
                    };
                    search.Click+=async delegate{await runQuery(0);};next.Click+=async delegate{await runQuery(cursor);};
                    stage.Click+=async delegate{
                        if(running)return;
                        using(var prompt=new Form{Text="Stage pinned V35 ZIP or V61 chunk manifest",Width=820,Height=180,StartPosition=FormStartPosition.CenterParent}){
                            manifest.Dock=DockStyle.Top;var ok=new Button{Text="Stage exact original into selected SQLite path",Dock=DockStyle.Bottom,Height=40,DialogResult=DialogResult.OK};prompt.Controls.Add(manifest);prompt.Controls.Add(ok);prompt.Controls.Add(new Label{Text="Relative source path only. Existing destination is never overwritten.",Dock=DockStyle.Fill});if(prompt.ShowDialog(dlg)!=DialogResult.OK){prompt.Controls.Remove(manifest);return;}prompt.Controls.Remove(manifest);
                        }
                        running=true;stage.Enabled=search.Enabled=next.Enabled=toField.Enabled=false;results.Items.Clear();queryId=null;info.Text="Staging original bytes...";
                        try{var args=new Dictionary<string,object>{{"source",manifest.Text.Trim()},{"destination",source.Text.Trim()}};string id=await Task.Run(()=>hub.Submit("HISTORICAL_V35_ATLAS_PREPARE",hub.Encode(args)));await WaitJob(id);if(!dlg.IsDisposed)info.Text="Exact original staged. Search to inspect.";}
                        catch(Exception ex){if(!dlg.IsDisposed)info.Text="HELD / "+ex.Message;}
                        finally{running=false;if(!dlg.IsDisposed)stage.Enabled=search.Enabled=true;}
                    };
                    toField.Click+=delegate{
                        if(running||queryId==null||results.CheckedItems.Count<1)return;
                        chosenRows.Clear();foreach(ListViewItem item in results.CheckedItems)chosenRows.Add((int)item.Tag);
                        chosenQuery=queryId;dlg.DialogResult=DialogResult.OK;
                    };
                    dlg.FormClosing+=delegate(object sender,FormClosingEventArgs e){if(running)e.Cancel=true;};
                    if(dlg.ShowDialog(this)!=DialogResult.OK)return;
                }
                long weight=(long)mass.Value;int count=(int)steps.Value;
                if(chosenRows.Count<1||chosenRows.Count>25||weight>1000000000000000L/chosenRows.Count||weight%(long)Math.Pow(4,count)!=0)throw new InvalidOperationException("Choose 1–25 original rows and mass divisible by 4^steps within total bound.");
                var compute=new Dictionary<string,object>{{"query_job_id",chosenQuery},{"row_ids",chosenRows.ToArray()},{"mass_per_row",weight},{"steps",count},{"destination","omega-atlas-field-"+Guid.NewGuid().ToString("N")+".csv"}};
                if(MessageBox.Show(this,"Compute a verified identity-mapped field from "+chosenRows.Count+" selected original records?","Explicit operation confirmation",MessageBoxButtons.OKCancel)!=DialogResult.OK)return;
                var export=await Task.Run(()=>hub.Submit("SPHERE_V35_TENSOR_EXPORT",hub.Encode(compute)));await WaitJob(export);Present(await Task.Run(()=>hub.LoadFrame(export)));
            });
        }
        private async Task OpenHistory(){
            await Act(async delegate{
                string cursor="";using(var dlg=new Form{Text="Open checkpoint / durable job history",Width=960,Height=580,StartPosition=FormStartPosition.CenterParent,BackColor=background,ForeColor=ink,Font=Font}){
                    var list=new ListView{Dock=DockStyle.Fill,View=View.Details,FullRowSelect=true,MultiSelect=false,BackColor=background,ForeColor=ink};list.Columns.Add("Operation",250);list.Columns.Add("State",110);list.Columns.Add("Exact job ID",300);
                    var bar=new FlowLayoutPanel{Dock=DockStyle.Top,Height=45};var older=new Button{Text="Older",AutoSize=true};var latest=new Button{Text="Latest",AutoSize=true};var open=new Button{Text="Open verified checkpoint",AutoSize=true};var inspect=new Button{Text="Inspect receipt",AutoSize=true};var id=new TextBox{Width=285};bar.Controls.AddRange(new Control[]{latest,older,id,open,inspect});dlg.Controls.Add(list);dlg.Controls.Add(bar);
                    Func<string,Task> load=async page=>{older.Enabled=latest.Enabled=false;try{var data=await Task.Run(()=>hub.History(page));if(dlg.IsDisposed)return;list.Items.Clear();foreach(var raw in (object[])data["jobs"]){var row=HubClient.Obj(raw);var item=new ListViewItem(HubClient.S(row,"operation"));item.SubItems.Add(HubClient.S(row,"state"));item.SubItems.Add(HubClient.S(row,"id"));list.Items.Add(item);}cursor=HubClient.S(data,"nextCursor");}catch(Exception ex){if(!dlg.IsDisposed)MessageBox.Show(dlg,ex.Message);}finally{if(!dlg.IsDisposed){older.Enabled=cursor!="";latest.Enabled=true;}}};
                    list.SelectedIndexChanged+=delegate{if(list.SelectedItems.Count==1)id.Text=list.SelectedItems[0].SubItems[2].Text;};older.Click+=async delegate{await load(cursor);};latest.Click+=async delegate{await load("");};open.Click+=delegate{if(HubClient.Hex(id.Text,32)){dlg.DialogResult=DialogResult.OK;dlg.Close();}};
                    inspect.Click+=async delegate{try{var job=await Task.Run(()=>hub.Detail(id.Text));if(!dlg.IsDisposed)ShowText(dlg,"Exact durable job receipt",hub.Encode(job));}catch(Exception ex){if(!dlg.IsDisposed)MessageBox.Show(dlg,ex.Message);}};
                    dlg.Shown+=async delegate{await load("");};if(dlg.ShowDialog(this)==DialogResult.OK){string chosen=id.Text;Present(await Task.Run(()=>hub.LoadFrame(chosen)));}
                }
            });
        }
        private static void ShowText(IWin32Window owner,string title,string content){using(var form=new Form{Text=title,Width=850,Height=550,StartPosition=FormStartPosition.CenterParent}){form.Controls.Add(new TextBox{Multiline=true,ReadOnly=true,ScrollBars=ScrollBars.Both,WordWrap=false,Dock=DockStyle.Fill,Text=content,Font=new Font("Consolas",10)});form.ShowDialog(owner);}}
        private async Task Intelligence(){
            await Act(async delegate{
                string[] available=await Task.Run(()=>hub.Models());if(available.Length==0)throw new InvalidOperationException("No installed local model. OMEGA does not fabricate a response or download models.");
                using(var dlg=new Form{Text="OMEGA / SAI local intelligence",Width=1040,Height=740,StartPosition=FormStartPosition.CenterParent,BackColor=background,ForeColor=ink,Font=Font}){
                    var model=new ComboBox{DropDownStyle=ComboBoxStyle.DropDownList,Dock=DockStyle.Top};model.Items.AddRange(available);model.SelectedIndex=0;
                    var transcript=new RichTextBox{Dock=DockStyle.Fill,ReadOnly=true,BackColor=background,ForeColor=ink,Font=new Font("Segoe UI",12)};
                    var prompt=new TextBox{Multiline=true,Dock=DockStyle.Fill,MaxLength=4096,ScrollBars=ScrollBars.Vertical,BackColor=background,ForeColor=ink};
                    var footer=new FlowLayoutPanel{Dock=DockStyle.Fill,WrapContents=true,AutoScroll=true};var send=new Button{Text="Send (Ctrl+Enter)",AutoSize=true};var fresh=new Button{Text="New conversation",AutoSize=true};var recover=new Button{Text="Resume exact job",AutoSize=true};var lookup=new TextBox{Width=265,MaxLength=32,AccessibleName="Exact conversation job ID"};var copy=new Button{Text="Copy last answer",AutoSize=true};var chatStatus=new Label{Dock=DockStyle.Fill,AutoEllipsis=true,Text="Ready · local model only"};var progress=new ProgressBar{Dock=DockStyle.Fill,Style=ProgressBarStyle.Marquee,MarqueeAnimationSpeed=0,Visible=false};footer.Controls.AddRange(new Control[]{send,fresh,recover,lookup,copy});
                    var layout=new TableLayoutPanel{Dock=DockStyle.Fill,ColumnCount=1,RowCount=6,Padding=new Padding(16)};layout.RowStyles.Add(new RowStyle(SizeType.Absolute,40));layout.RowStyles.Add(new RowStyle(SizeType.Percent,100));layout.RowStyles.Add(new RowStyle(SizeType.Absolute,100));layout.RowStyles.Add(new RowStyle(SizeType.Absolute,76));layout.RowStyles.Add(new RowStyle(SizeType.Absolute,24));layout.RowStyles.Add(new RowStyle(SizeType.Absolute,8));layout.Controls.Add(model,0,0);layout.Controls.Add(transcript,0,1);layout.Controls.Add(prompt,0,2);layout.Controls.Add(footer,0,3);layout.Controls.Add(chatStatus,0,4);layout.Controls.Add(progress,0,5);dlg.Controls.Add(layout);
                    string previous=null,pendingId=null,lastAnswer=null,uncertainPrompt=null,uncertainModel=null,uncertainParent=null;bool running=false,submissionUncertain=false;
                    model.AccessibleName="Installed local AI model";prompt.AccessibleName="Your message";transcript.AccessibleName="Conversation transcript";
                    dlg.MinimumSize=new Size(760,540);
                    Action<string> append=text=>{transcript.AppendText(text+"\n\n");transcript.SelectionStart=transcript.TextLength;transcript.ScrollToCaret();};
                    Action<bool> controls=enabled=>{bool availableToSend=enabled&&pendingId==null&&!submissionUncertain;send.Enabled=availableToSend;fresh.Enabled=model.Enabled=availableToSend;recover.Enabled=enabled;lookup.ReadOnly=!enabled||pendingId!=null;copy.Enabled=enabled&&!String.IsNullOrEmpty(lastAnswer);progress.Visible=!enabled;progress.MarqueeAnimationSpeed=enabled?0:30;};
                    Action reset=()=>{previous=null;lastAnswer=null;transcript.Clear();lookup.Clear();chatStatus.Text="Ready · new conversation";controls(true);};
                    fresh.Click+=delegate{reset();prompt.Focus();};
                    model.SelectedIndexChanged+=delegate{if(!running)reset();};
                    copy.Click+=delegate{if(!String.IsNullOrEmpty(lastAnswer)){try{Clipboard.SetText(lastAnswer);chatStatus.Text="Last answer copied";}catch(Exception ex){chatStatus.Text="Copy held: "+ex.Message;}}};
                    prompt.KeyDown+=delegate(object sender,KeyEventArgs e){if(e.Control&&e.KeyCode==Keys.Enter){e.SuppressKeyPress=true;e.Handled=true;if(send.Enabled)send.PerformClick();}};
                    recover.Click+=async delegate{
                        if(running)return;running=true;controls(false);
                        string requested=pendingId??lookup.Text.Trim();
                        try{
                            chatStatus.Text="Checking exact conversation receipt…";
                            var job=await Task.Run(()=>hub.Detail(requested));
                            if(HubClient.S(job,"operation")!="LOCAL_CHAT")throw new InvalidOperationException("Local conversation job required.");
                            if(submissionUncertain){var submitted=HubClient.Obj(job["args"]);if(HubClient.S(submitted,"prompt")!=uncertainPrompt||HubClient.S(submitted,"model")!=uncertainModel||HubClient.S(submitted,"previous_job_id")!=(uncertainParent??""))throw new InvalidOperationException("Job does not match the uncertain submission.");}
                            string state=HubClient.S(job,"state");
                            if(state=="QUEUED"||state=="RUNNING"){
                                pendingId=requested;lookup.Text=requested;chatStatus.Text=state+" · same job, no new submission";
                                job=await WaitJob(requested);state=HubClient.S(job,"state");
                            }
                            if(state=="HELD"||state=="FAILED"||state=="CANCELLED"){
                                pendingId=null;submissionUncertain=false;
                                append("Job "+requested+" / "+state+" / "+HubClient.S(job,"error"));
                                chatStatus.Text="Terminal job inspected · edit draft or continue from the last completed turn";
                                return;
                            }
                            var data=HubClient.Obj(job["result"]);
                            if(state!="COMPLETED"||HubClient.S(data,"schema")!="OMEGA_LOCAL_CHAT_R916"||!HubClient.Hex(HubClient.S(job,"result_sha256"),64))throw new InvalidOperationException("Completed local conversation receipt required.");
                            string actual=HubClient.S(data,"model");if(Array.IndexOf(available,actual)<0)throw new InvalidOperationException("Original conversation model is not installed.");
                            // Fetch actual historical receipts, not reconstructed text.
                            var chain=await Task.Run(()=>{
                                var result=new List<Dictionary<string,object>>();var seen=new HashSet<string>();var currentJob=job;
                                while(currentJob!=null&&result.Count<9){
                                    string id=HubClient.S(currentJob,"id");
                                    if(!seen.Add(id)||HubClient.S(currentJob,"operation")!="LOCAL_CHAT"||HubClient.S(currentJob,"state")!="COMPLETED"||!HubClient.Hex(HubClient.S(currentJob,"result_sha256"),64))throw new InvalidOperationException("Conversation lineage held.");
                                    var r=HubClient.Obj(currentJob["result"]);var args=HubClient.Obj(currentJob["args"]);
                                    if(HubClient.S(r,"schema")!="OMEGA_LOCAL_CHAT_R916"||HubClient.S(r,"model")!=actual||HubClient.S(r,"previousJobId")!=HubClient.S(args,"previous_job_id"))throw new InvalidOperationException("Conversation lineage mismatch.");
                                    result.Add(currentJob);string parent=HubClient.S(r,"previousJobId");
                                    if(parent.Length==0||result.Count>=9)break;
                                    currentJob=hub.Detail(parent);
                                }
                                result.Reverse();return result;
                            });
                            model.SelectedItem=actual;previous=requested;pendingId=null;submissionUncertain=false;lookup.Text=previous;transcript.Clear();
                            if(HubClient.S(HubClient.Obj(chain[0]["result"]),"previousJobId")!="")append("Showing the latest nine completed turns; earlier receipts are retained.");
                            foreach(var turn in chain)append("You\n"+HubClient.S(HubClient.Obj(turn["args"]),"prompt")+"\n\nOMEGA\n"+HubClient.S(HubClient.Obj(turn["result"]),"response"));
                            lastAnswer=HubClient.S(data,"response");if(prompt.Text==uncertainPrompt)prompt.Clear();uncertainPrompt=uncertainModel=uncertainParent=null;chatStatus.Text="Recovered "+chain.Count+" completed turns · "+previous;
                        }catch(Exception ex){append("HELD / "+ex.Message);chatStatus.Text="Recovery held · inspect the same job; no automatic retry";}finally{running=false;controls(true);}
                    };
                    send.Click+=async delegate{
                        if(running||pendingId!=null||submissionUncertain||String.IsNullOrWhiteSpace(prompt.Text))return;running=true;controls(false);
                        string question=prompt.Text,selectedModel=Convert.ToString(model.SelectedItem);
                        var args=new Dictionary<string,object>{{"model",selectedModel},{"prompt",question},{"num_predict",512}};if(previous!=null)args["previous_job_id"]=previous;
                        append("You\n"+question);prompt.Clear();chatStatus.Text="Submitting local message…";uncertainPrompt=question;uncertainModel=selectedModel;uncertainParent=previous;submissionUncertain=true;
                        try{
                            var id=await Task.Run(()=>hub.Submit("LOCAL_CHAT",hub.Encode(args)));pendingId=id;submissionUncertain=false;lookup.Text=id;chatStatus.Text="Generating · "+id;
                            var job=await WaitJob(id);var data=HubClient.Obj(job["result"]);
                            if(HubClient.S(data,"schema")!="OMEGA_LOCAL_CHAT_R916"||HubClient.S(data,"model")!=selectedModel||!HubClient.Hex(HubClient.S(job,"result_sha256"),64))throw new InvalidOperationException("Unexpected conversation receipt.");
                            previous=id;lastAnswer=HubClient.S(data,"response");pendingId=null;uncertainPrompt=uncertainModel=uncertainParent=null;append("OMEGA / "+selectedModel+"\n"+lastAnswer+"\nReceipt "+HubClient.S(job,"result_sha256"));chatStatus.Text="Completed · "+id;
                            object performanceValue;
                            if(data.TryGetValue("performance",out performanceValue)&&performanceValue is Dictionary<string,object>){
                                var performance=(Dictionary<string,object>)performanceValue;
                                object metric;
                                if(performance.TryGetValue("clientElapsedNs",out metric))
                                    append("Local request elapsed: "+(Convert.ToDouble(metric)/1000000000.0).ToString("0.00")+" s");
                                if(performance.TryGetValue("reportedTokensPerSecond",out metric))
                                    append("Backend-reported generation: "+Convert.ToDouble(metric).ToString("0.00")+" tokens/s (not GPU proof)");
                            }
                            object omitted;
                            if(data.TryGetValue("omittedPriorTurns",out omitted)&&Convert.ToInt32(omitted)>0)
                                append("Context: "+HubClient.S(data,"contextTurns")+" recent turns; "+Convert.ToInt32(omitted)+" older turns preserved in receipts but not sent to the model.");
                            object effective;
                            if(data.TryGetValue("effectiveGenerationBudget",out effective)&&Convert.ToInt32(effective)>512)
                                append("Reasoning-aware generation budget: "+Convert.ToInt32(effective)+" tokens.");
                            object truncated;
                            if(data.TryGetValue("answerMayBeTruncated",out truncated)&&truncated is bool&&(bool)truncated)
                                append("Model stopped at its token limit; answer may be incomplete.");
                        }catch(Exception ex){append("HELD / "+ex.Message+"\nInspect the exact job before retrying.");if(String.IsNullOrEmpty(prompt.Text))prompt.Text=question;chatStatus.Text=submissionUncertain?"Submission uncertain · locate exact job in History before continuing":"Delivery unresolved · use Resume exact job";}finally{running=false;controls(true);prompt.Focus();}
                    };
                    dlg.FormClosing+=delegate(object sender,FormClosingEventArgs e){if(running){e.Cancel=true;return;}if((pendingId!=null||submissionUncertain)&&MessageBox.Show(dlg,"A job may still be running. Its receipt remains in History. Close without resubmitting?","Unresolved local job",MessageBoxButtons.YesNo,MessageBoxIcon.Warning)!=DialogResult.Yes)e.Cancel=true;};
                    controls(true);
                    append("Local Ollama only. Ask in your preferred language. Recent conversation context is recovered from durable verified job receipts; older turns remain stored. Model output is advisory; it cannot dispatch actions.");
                    dlg.ShowDialog(this);
                }
            });
        }
        private async Task Advanced(){
            await Act(async delegate{
                var catalog=await Task.Run(()=>hub.Operations());string op=null,args=null,eventName=null;long delay=0;
                using(var form=new Form{Text="OMEGA / Governed execution",Width=820,Height=680,StartPosition=FormStartPosition.CenterParent,BackColor=background,ForeColor=ink,Font=Font}){
                    var layout=new TableLayoutPanel{Dock=DockStyle.Fill,RowCount=4,ColumnCount=1,Padding=new Padding(16)};
                    layout.RowStyles.Add(new RowStyle(SizeType.Absolute,42));layout.RowStyles.Add(new RowStyle(SizeType.Percent,100));layout.RowStyles.Add(new RowStyle(SizeType.Absolute,42));layout.RowStyles.Add(new RowStyle(SizeType.Absolute,48));
                    var combo=new ComboBox{Dock=DockStyle.Fill,DropDownStyle=ComboBoxStyle.DropDownList};combo.Items.AddRange(catalog);layout.Controls.Add(combo,0,0);
                    var scroll=new Panel{Dock=DockStyle.Fill,AutoScroll=true};layout.Controls.Add(scroll,0,1);
                    var editors=new Dictionary<string,Control>();OperationInputs.Field[] fields=null;
                    var schedule=new FlowLayoutPanel{Dock=DockStyle.Fill};var delayBox=new NumericUpDown{Minimum=0,Maximum=604800,Width=100};var eventBox=new TextBox{Width=220,MaxLength=64};
                    schedule.Controls.Add(new Label{Text="Delay (seconds)",AutoSize=true});schedule.Controls.Add(delayBox);schedule.Controls.Add(new Label{Text="Optional release event",AutoSize=true});schedule.Controls.Add(eventBox);layout.Controls.Add(schedule,0,2);
                    var button=new Button{Dock=DockStyle.Fill,Text="Review and queue operation"};layout.Controls.Add(button,0,3);form.Controls.Add(layout);
                    Action rebuild=()=>{
                        while(scroll.Controls.Count>0)scroll.Controls[0].Dispose();editors.Clear();
                        fields=OperationInputs.Describe(Convert.ToString(combo.SelectedItem),current==null?"":current.Id);
                        var rows=new TableLayoutPanel{AutoSize=true,Dock=DockStyle.Top,ColumnCount=1};
                        if(fields.Length==0)rows.Controls.Add(new Label{Text="Original R195 source authority required. This operation remains held.",AutoSize=true});
                        foreach(var f in fields){
                            rows.Controls.Add(new Label{Text=f.Label,AutoSize=true,ForeColor=ink,Margin=new Padding(0,8,0,3)});
                            Control input;
                            if(f.Kind=="gate"){var select=new ComboBox{DropDownStyle=ComboBoxStyle.DropDownList,Dock=DockStyle.Top};select.Items.AddRange(new object[]{"","STAY","TURN","ESCALATE","ADMIT"});select.SelectedIndex=0;input=select;}
                            else {input=new TextBox{Text=f.Default,Dock=DockStyle.Top,Multiline=f.Kind=="multi"||f.Kind=="paths",Height=f.Kind=="multi"||f.Kind=="paths"?86:28,BackColor=background,ForeColor=ink,MaxLength=8192};}
                            editors.Add(f.Name,input);rows.Controls.Add(input);
                            if(f.Kind=="model"){var discover=new Button{Text="Find installed models",AutoSize=true};var modelInput=input;discover.Click+=async delegate{try{var names=await Task.Run(()=>hub.Models());if(modelInput.IsDisposed)return;if(names.Length==0)throw new InvalidOperationException("No local model installed.");using(var choose=new Form{Text="Installed models",Width=500,Height=340,StartPosition=FormStartPosition.CenterParent}){var list=new ListBox{Dock=DockStyle.Fill};list.Items.AddRange(names);var select=new Button{Text="Use selected model",Dock=DockStyle.Bottom,DialogResult=DialogResult.OK};choose.Controls.Add(list);choose.Controls.Add(select);if(choose.ShowDialog(form)==DialogResult.OK&&list.SelectedItem!=null)modelInput.Text=Convert.ToString(list.SelectedItem);}}catch(Exception ex){if(!form.IsDisposed)MessageBox.Show(form,ex.Message);}};rows.Controls.Add(discover);}
                        }
                        scroll.Controls.Add(rows);
                    };
                    combo.SelectedIndexChanged+=delegate{rebuild();};combo.SelectedIndex=0;
                    button.Click+=delegate{
                        try{
                            op=Convert.ToString(combo.SelectedItem);var values=new Dictionary<string,string>();foreach(var entry in editors)values[entry.Key]=entry.Value.Text;
                            args=hub.Encode(OperationInputs.Parse(op,fields,values));delay=(long)delayBox.Value;eventName=eventBox.Text.Trim();
                            if(eventName!=""&&!Regex.IsMatch(eventName,"^[A-Za-z_][A-Za-z0-9_]{0,63}$"))throw new InvalidOperationException("Release event must be an identifier.");
                            if(MessageBox.Show(form,"Queue "+op+" under the approved root?"+(delay>0?"\nDelayed "+delay+" seconds.":"")+(eventName!=""?"\nWait for event "+eventName:""),"Explicit operation confirmation",MessageBoxButtons.OKCancel)==DialogResult.OK)form.DialogResult=DialogResult.OK;
                        }catch(Exception ex){MessageBox.Show(form,ex.Message);}
                    };
                    if(form.ShowDialog(this)!=DialogResult.OK)return;
                }
                string id=await Task.Run(()=>hub.Submit(op,args,delay,eventName));
                if(delay>0||!String.IsNullOrEmpty(eventName)){status.Text="Durable scheduled job / "+id;return;}
                var result=await WaitJob(id);
                if(op=="SPHERE_TENSOR_EXPORT"||op=="SPHERE_TENSOR_CONTINUE"||op=="SPHERE_V35_TENSOR_EXPORT"||op=="SPHERE_ATLAS_TENSOR_EXPORT")Present(await Task.Run(()=>hub.LoadFrame(id)));
                else ShowText(this,"Returned job / "+id,hub.Encode(result));
                status.Text="Completed "+op+" / "+id;
            });
        }
    }
    internal static class Program {
        [STAThread] internal static int Main(string[] args) {
            bool selfTest=args.Length==2&&args[1]=="--self-test", modelTest=args.Length==2&&args[1]=="--model-self-test";
            try {
                if(args.Length!=1&&!selfTest&&!modelTest)throw new InvalidOperationException("Launch using OPEN-OMEGA-DESKTOP.cmd.");
                string root=Path.GetFullPath(args[0]);var hub=new HubClient(root);
                Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);
                if(modelTest){
                    string model="omega-ci-fixture:latest";if(Array.IndexOf(hub.Models(),model)<0)throw new InvalidOperationException("Fixture discovery failed.");
                    string parent=null;
                    for(int i=0;i<2;i++){
                        var request=new Dictionary<string,object>{{"model",model},{"prompt","Native conversation turn "+i},{"num_predict",32}};if(parent!=null)request["previous_job_id"]=parent;
                        string id=hub.Submit("LOCAL_CHAT",hub.Encode(request));Dictionary<string,object> job=null;
                        for(int poll=0;poll<150;poll++){job=hub.Detail(id);var state=HubClient.S(job,"state");if(state=="COMPLETED"||state=="HELD"||state=="FAILED")break;Thread.Sleep(100);}
                        if(job==null||HubClient.S(job,"state")!="COMPLETED"||!HubClient.Hex(HubClient.S(job,"result_sha256"),64))throw new InvalidOperationException("Native conversation execution failed: "+(job==null?"no receipt":HubClient.S(job,"state")+" / "+HubClient.S(job,"error")));
                        var data=HubClient.Obj(job["result"]);if(HubClient.S(data,"schema")!="OMEGA_LOCAL_CHAT_R916"||HubClient.S(data,"response")!="R899_COMPILED_WORKER_RETURNED_ACTUAL_LOCAL_HTTP_RESPONSE"||HubClient.S(data,"previousJobId")!=(parent??"")||Convert.ToInt32(data["contextTurns"])!=i+1)throw new InvalidOperationException("Native conversation lineage failed.");
                        parent=id;
                    }
                    return 0;
                }
                if(selfTest){
                    hub.Status();var ops=hub.Operations();foreach(var op in ops)OperationInputs.Describe(op,"");
                    if(ops.Length!=29)throw new InvalidOperationException("Native operation catalog census changed; update the input contracts.");if(Array.IndexOf(ops,"HISTORICAL_V35_ATLAS_PREPARE")<0||Array.IndexOf(ops,"HISTORICAL_B043_RECONSTRUCT")<0||Array.IndexOf(ops,"LOCAL_CHAT")<0)throw new InvalidOperationException("Incomplete operation catalog.");
                    var id=hub.Submit("SPHERE_TENSOR_STEP","{\"seeds\":[{\"cell\":0,\"lane\":0,\"mass\":4096}],\"steps\":4,\"cell_axis\":0,\"lane_axis\":1}");
                    Dictionary<string,object> job=null;
                    for(int i=0;i<100;i++){job=hub.Detail(id);var state=HubClient.S(job,"state");if(state=="COMPLETED"||state=="HELD"||state=="FAILED")break;Thread.Sleep(100);}
                    if(job==null||HubClient.S(job,"state")!="COMPLETED"||!HubClient.Hex(HubClient.S(job,"result_sha256"),64))throw new InvalidOperationException("Native desktop tensor return failed.");
                    var result=HubClient.Obj(job["result"]);
                    if(HubClient.S(result,"schema")!="OMEGA_IMPLICIT_CELL_LANE_TENSOR_R902"||Convert.ToInt64(result["totalMassBefore"])!=4096||Convert.ToInt64(result["totalMassAfter"])!=4096||!HubClient.False(result,"gpuComputeProven"))throw new InvalidOperationException("Tensor conservation or authority mismatch.");
                    string export=hub.Submit("SPHERE_TENSOR_EXPORT","{\"seeds\":[{\"cell\":1729,\"lane\":9,\"mass\":4096}],\"steps\":4,\"cell_axis\":0,\"lane_axis\":1,\"destination\":\"native-field-proof.csv\"}");
                    for(int i=0;i<100;i++){job=hub.Detail(export);if(HubClient.S(job,"state")=="COMPLETED")break;if(HubClient.S(job,"state")=="HELD"||HubClient.S(job,"state")=="FAILED")throw new InvalidOperationException("Native export refused.");Thread.Sleep(100);}
                    var field=hub.LoadFrame(export);
                    if(field.Total!=4096||field.Active<2||field.Rows<field.Active||field.Mass[1729]<=0||!field.Components.ContainsKey(1729)||field.Components[1729].Count!=field.Lanes[1729])throw new InvalidOperationException("Native complete state load failed.");
                    using(var canvas=new FieldCanvas()){canvas.Size=new Size(620,620);canvas.ShowFrame(field);using(var bmp=new Bitmap(620,620)){canvas.DrawToBitmap(bmp,new Rectangle(0,0,620,620));int pixelX=50+(int)((1729%144+0.5)*520/144),pixelY=50+(int)((1729/144+0.5)*520/144);var observed=bmp.GetPixel(pixelX,pixelY);if(observed.G<100||observed.B<130||observed.ToArgb()==bmp.GetPixel(310,310).ToArgb())throw new InvalidOperationException("Native visual projection did not paint the verified occupied cell.");}}
                    var originalGeometry=ShellGeometry.Load();if(originalGeometry.Points.Length!=20736||originalGeometry.From.Length!=360)throw new InvalidOperationException("Canonical shell geometry census failed.");
                    using(var shellCanvas=new FieldCanvas()){shellCanvas.Size=new Size(620,620);shellCanvas.ShowFrame(field);shellCanvas.ToggleShell();using(var bmp=new Bitmap(620,620)){shellCanvas.DrawToBitmap(bmp,new Rectangle(0,0,620,620));int observed=0;for(int y=100;y<520;y+=2)for(int x=100;x<520;x+=2){var p=bmp.GetPixel(x,y);if(p.G>100&&p.B>130)observed++;}if(observed==0)throw new InvalidOperationException("Native canonical shell field not rendered.");}}
                    hub.History("");using(var form=new Workspace(hub,root)){form.CreateControl();if(form.Controls.Count!=1)throw new InvalidOperationException("Native workspace construction failed.");}
                    return 0;
                }
                using(var form=new Workspace(hub,root))Application.Run(form);return 0;
            } catch(Exception ex) {
                if(!selfTest&&!modelTest)MessageBox.Show(ex.Message,"OMEGA startup held",MessageBoxButtons.OK,MessageBoxIcon.Error);
                else Console.Error.WriteLine("Native self-test held: "+ex.GetType().Name+" / "+ex.Message);
                return 1;
            }
        }
    }
}