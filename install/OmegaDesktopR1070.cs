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
        internal string Submit(string op, string args) {
            var job = Obj(Request("/api/hub/jobs",new Dictionary<string,object>{{"operation",op},{"args",Decode(args)}})["job"]);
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
            for(int i=0;i<240;i++){var job=await Task.Run(()=>hub.Detail(id));string state=HubClient.S(job,"state");if(state=="COMPLETED")return job;if(state=="HELD"||state=="FAILED"||state=="CANCELLED")throw new InvalidOperationException(id+" / "+state+" / "+HubClient.S(job,"error"));if(IsDisposed)throw new InvalidOperationException("Window closed; inspect existing job.");status.Text=state+" / "+id;await Task.Delay(500);}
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
        private async Task Advanced(){
            await Act(async delegate{
                var catalog=await Task.Run(()=>hub.Operations());string op=null,args=null;
                using(var form=new Form{Text="Governed operation catalog",Width=760,Height=490,StartPosition=FormStartPosition.CenterParent,BackColor=background,ForeColor=ink,Font=Font}){
                    var combo=new ComboBox{Dock=DockStyle.Top,DropDownStyle=ComboBoxStyle.DropDownList};combo.Items.AddRange(catalog);combo.SelectedIndex=0;
                    var input=new TextBox{Dock=DockStyle.Fill,Multiline=true,ScrollBars=ScrollBars.Both,Text="{}",Font=new Font("Consolas",11)};
                    var button=new Button{Dock=DockStyle.Bottom,Height=45,Text="Review and submit"};button.Click+=delegate{try{hub.Decode(input.Text);op=Convert.ToString(combo.SelectedItem);args=input.Text;if(MessageBox.Show(form,"Submit "+op+" to the approved-root Hub?","Explicit operation confirmation",MessageBoxButtons.OKCancel)==DialogResult.OK)form.DialogResult=DialogResult.OK;}catch(Exception ex){MessageBox.Show(form,ex.Message);}};
                    form.Controls.Add(input);form.Controls.Add(combo);form.Controls.Add(button);if(form.ShowDialog(this)!=DialogResult.OK)return;
                }
                string id=await Task.Run(()=>hub.Submit(op,args));var result=await WaitJob(id);ShowText(this,"Returned job / "+id,hub.Encode(result));status.Text="Completed "+op+" / "+id;
            });
        }
    }
    internal static class Program {
        [STAThread] internal static int Main(string[] args) {
            bool selfTest=args.Length==2&&args[1]=="--self-test";
            try {
                if(args.Length!=1&&!selfTest)throw new InvalidOperationException("Launch using OPEN-OMEGA-DESKTOP.cmd.");
                string root=Path.GetFullPath(args[0]);var hub=new HubClient(root);
                Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);
                if(selfTest){
                    hub.Status();var ops=hub.Operations();if(Array.IndexOf(ops,"HISTORICAL_V35_ATLAS_PREPARE")<0||Array.IndexOf(ops,"HISTORICAL_B043_RECONSTRUCT")<0||Array.IndexOf(ops,"LOCAL_CHAT")<0)throw new InvalidOperationException("Incomplete operation catalog.");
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
                if(!selfTest)MessageBox.Show(ex.Message,"OMEGA startup held",MessageBoxButtons.OK,MessageBoxIcon.Error);
                return 1;
            }
        }
    }
}