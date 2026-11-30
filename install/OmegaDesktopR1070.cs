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
                if(frame.Rows>100000||frame.Total>1000000000000000L)throw new InvalidOperationException("Checkpoint bounds held.");
                state.Append(p[0]).Append(':').Append(p[1]).Append(':').Append(p[2]).Append('\n');
            }
            if(frame.Rows!=Convert.ToInt32(result["exportedRows"])||frame.Rows!=Convert.ToInt32(tensor["activeComponents"])||frame.Total!=Convert.ToInt64(tensor["totalMassAfter"])||frame.Total!=Convert.ToInt64(tensor["totalMassBefore"])||Hash(Encoding.ASCII.GetBytes(state.ToString()))!=frame.StateSha)throw new InvalidOperationException("Full state digest or mass mismatch.");
            foreach(long m in frame.Mass)if(m>0){frame.Active++;frame.Max=Math.Max(frame.Max,m);}
            if(frame.Active==0)throw new InvalidOperationException("Empty verified checkpoint.");
            return frame;
        }
    }
    internal sealed class FieldCanvas : Control {
        private FieldFrame frame;
        private Bitmap grid;
        private float zoom=1; private PointF offset; private Point drag; private bool dragging;
        private int cell=-1;
        internal event Action<int> CellPicked;
        internal FieldCanvas() { DoubleBuffered=true; ResizeRedraw=true; BackColor=Color.FromArgb(8,16,24); Dock=DockStyle.Fill; TabStop=true; }
        internal void ShowFrame(FieldFrame next) {
            var image=new Bitmap(144,144);
            for(int i=0;i<20736;i++){
                long m=next.Mass[i];double a=m==0?0:Math.Log(1.0+m)/Math.Log(1.0+next.Max);
                image.SetPixel(i%144,i/144,m==0?Color.FromArgb(16,30,43):Color.FromArgb((int)(35+205*a),(int)(110+140*a),(int)(140+105*a)));
            }
            if(grid!=null)grid.Dispose();grid=image;frame=next;cell=-1;ResetView();
        }
        internal void ResetView(){zoom=1;offset=PointF.Empty;Invalidate();}
        private RectangleF FieldRect(){float size=Math.Max(1,Math.Min(Width-100,Height-100))*zoom;return new RectangleF((Width-size)/2+offset.X,(Height-size)/2+offset.Y,size,size);}
        protected override void OnPaint(PaintEventArgs e){
            base.OnPaint(e);var g=e.Graphics;g.Clear(BackColor);g.SmoothingMode=SmoothingMode.AntiAlias;
            var rect=FieldRect();
            if(grid!=null){
                g.InterpolationMode=InterpolationMode.NearestNeighbor;g.PixelOffsetMode=PixelOffsetMode.Half;g.DrawImage(grid,rect);
                using(var pen=new Pen(Color.FromArgb(46,92,106),1))for(int i=0;i<=12;i++){float p=i*rect.Width/12;g.DrawLine(pen,rect.X+p,rect.Y,rect.X+p,rect.Bottom);g.DrawLine(pen,rect.X,rect.Y+p,rect.Right,rect.Y+p);}
                if(cell>=0)using(var pen=new Pen(Color.Gold,2)){float w=rect.Width/144;g.DrawRectangle(pen,rect.X+cell%144*w,rect.Y+cell/144*w,w,w);}
            }else{
                // Empty workspace deliberately has no invented mass or computation.
                using(var pen=new Pen(Color.FromArgb(28,54,69),1)){for(int i=0;i<=12;i++){float p=i*rect.Width/12;g.DrawLine(pen,rect.X+p,rect.Y,rect.X+p,rect.Bottom);g.DrawLine(pen,rect.X,rect.Y+p,rect.Right,rect.Y+p);}}
                using(var font=new Font("Segoe UI",18,FontStyle.Regular))using(var brush=new SolidBrush(Color.FromArgb(162,190,207)))using(var fmt=new StringFormat{Alignment=StringAlignment.Center,LineAlignment=StringAlignment.Center})g.DrawString("Create or open a verified field",font,brush,new RectangleF(0,0,Width,Height),fmt);
            }
            using(var brush=new SolidBrush(Color.FromArgb(160,192,205)))using(var font=new Font("Segoe UI",10)){
                g.DrawString("12⁴  /  144 × 144  /  Cell-mass projection",font,brush,18,14);
                g.DrawString("Wheel: zoom   •   Right drag: pan   •   Click: inspect address",font,brush,18,Height-28);
            }
        }
        protected override void OnMouseWheel(MouseEventArgs e){float old=zoom;zoom=Math.Max(0.5f,Math.Min(32f,zoom*(e.Delta>0?1.25f:0.8f)));float ratio=zoom/old;offset=new PointF(e.X-Width/2f-(e.X-Width/2f-offset.X)*ratio,e.Y-Height/2f-(e.Y-Height/2f-offset.Y)*ratio);Invalidate();}
        protected override void OnMouseDown(MouseEventArgs e){Focus();if(e.Button==MouseButtons.Right){drag=e.Location;dragging=true;Capture=true;return;}if(e.Button!=MouseButtons.Left||frame==null)return;var r=FieldRect();if(!r.Contains(e.Location))return;int x=(int)((e.X-r.X)*144/r.Width),y=(int)((e.Y-r.Y)*144/r.Height);if(x<0||x>=144||y<0||y>=144)return;cell=y*144+x;Invalidate();if(CellPicked!=null)CellPicked(cell);}
        protected override void OnMouseMove(MouseEventArgs e){if(dragging){offset=new PointF(offset.X+e.X-drag.X,offset.Y+e.Y-drag.Y);drag=e.Location;Invalidate();}}
        protected override void OnMouseUp(MouseEventArgs e){dragging=false;Capture=false;}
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
        private bool busy;
        internal Workspace(HubClient client,string approvedRoot) {
            hub=client;Text="OMEGA  |  Field Studio";MinimumSize=new Size(1000,700);Size=new Size(1420,900);StartPosition=FormStartPosition.CenterScreen;BackColor=background;ForeColor=ink;Font=new Font("Segoe UI",10);
            var root=new TableLayoutPanel{Dock=DockStyle.Fill,ColumnCount=1,RowCount=5,BackColor=background};
            root.RowStyles.Add(new RowStyle(SizeType.Absolute,56));root.RowStyles.Add(new RowStyle(SizeType.Absolute,46));root.RowStyles.Add(new RowStyle(SizeType.Absolute,42));root.RowStyles.Add(new RowStyle(SizeType.Percent,100));root.RowStyles.Add(new RowStyle(SizeType.Absolute,68));
            var heading=new Label{Text="OMEGA    /    FIELD STUDIO",ForeColor=ink,Font=new Font("Segoe UI",20),Dock=DockStyle.Fill,TextAlign=ContentAlignment.MiddleLeft,Padding=new Padding(20,0,0,0)};root.Controls.Add(heading,0,0);
            commands.Dock=DockStyle.Fill;commands.GripStyle=ToolStripGripStyle.Hidden;commands.BackColor=Color.FromArgb(26,43,56);commands.ForeColor=ink;commands.Font=new Font("Segoe UI",11);commands.Padding=new Padding(12,0,12,0);
            ActionButton("Create field",async()=>await Generate(false));
            ActionButton("Continue",async()=>await Generate(true));
            ActionButton("Open checkpoint",async()=>await OpenHistory());
            ActionButton("Export verified SVG",async()=>await Render());
            ActionButton("Fit view",()=>{canvas.ResetView();return Task.FromResult(0);});
            commands.Items.Add(new ToolStripSeparator());ActionButton("All operations…",async()=>await Advanced());root.Controls.Add(commands,0,1);
            var inputs=new FlowLayoutPanel{Dock=DockStyle.Fill,WrapContents=false,Padding=new Padding(15,4,0,0),BackColor=Color.FromArgb(19,31,42)};
            Number(inputs,"Cell",seed,0,20735,0,88);Number(inputs,"Lane",lane,0,20735,0,88);Number(inputs,"Mass",mass,1,1000000000000000M,1048576,165);Number(inputs,"Steps",steps,1,8,4,65);
            metrics.AutoSize=true;metrics.ForeColor=accent;metrics.Margin=new Padding(20,7,0,0);metrics.Text="No checkpoint loaded";inputs.Controls.Add(metrics);root.Controls.Add(inputs,0,2);
            canvas.CellPicked+=delegate(int id){if(current==null)return;seed.Value=id;address.Text="Cell "+id+"  /  digits "+(id%12)+" · "+((id/12)%12)+" · "+((id/144)%12)+" · "+(id/1728)+"  /  mass "+current.Mass[id].ToString("N0")+"  /  "+current.Lanes[id]+" active lanes";};root.Controls.Add(canvas,0,3);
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
        private async Task Generate(bool continuation){
            if(continuation&&current==null){status.Text="Open or create a verified checkpoint first.";return;}
            int count=(int)steps.Value;long weight=(long)mass.Value;
            if(!continuation&&weight%(long)Math.Pow(4,count)!=0){status.Text="Seed mass must be divisible by 4^steps.";return;}
            string dest="omega-field-"+Guid.NewGuid().ToString("N")+".csv";
            string op=continuation?"SPHERE_TENSOR_CONTINUE":"SPHERE_TENSOR_EXPORT";
            var args=new Dictionary<string,object>{{"destination",dest},{"steps",count},{"cell_axis",0},{"lane_axis",1}};
            if(continuation)args["export_job_id"]=current.Id;else args["seeds"]=new[]{new Dictionary<string,object>{{"cell",(int)seed.Value},{"lane",(int)lane.Value},{"mass",weight}}};
            if(MessageBox.Show(this,"Create a new verified checkpoint in the approved project?\n"+dest,"Explicit operation confirmation",MessageBoxButtons.OKCancel,MessageBoxIcon.Question)!=DialogResult.OK)return;
            await Act(async delegate{string id=await Task.Run(()=>hub.Submit(op,hub.Encode(args)));await WaitJob(id);Present(await Task.Run(()=>hub.LoadFrame(id)));});
        }
        private async Task Render(){
            if(current==null){status.Text="Open a checkpoint first.";return;}string dest="omega-projection-"+Guid.NewGuid().ToString("N")+".svg";
            string source=current.Id;
            await Act(async delegate{var id=await Task.Run(()=>hub.Submit("SPHERE_TENSOR_RENDER",hub.Encode(new Dictionary<string,object>{{"export_job_id",source},{"destination",dest}})));var job=await WaitJob(id);var artifact=HubClient.Obj(HubClient.Obj(job["result"])["artifact"]);status.Text="Verified SVG created / "+HubClient.S(artifact,"path")+" / "+HubClient.S(artifact,"sha256");});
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
                    if(field.Total!=4096||field.Active<2||field.Rows<field.Active||field.Mass[1729]<=0)throw new InvalidOperationException("Native complete state load failed.");
                    using(var canvas=new FieldCanvas()){canvas.Size=new Size(620,620);canvas.ShowFrame(field);using(var bmp=new Bitmap(620,620)){canvas.DrawToBitmap(bmp,new Rectangle(0,0,620,620));int pixelX=50+(int)((1729%144+0.5)*520/144),pixelY=50+(int)((1729/144+0.5)*520/144);var observed=bmp.GetPixel(pixelX,pixelY);if(observed.G<100||observed.B<130||observed.ToArgb()==bmp.GetPixel(310,310).ToArgb())throw new InvalidOperationException("Native visual projection did not paint the verified occupied cell.");}}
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