using System;
using System.Collections.Generic;
using System.Drawing;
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
        internal string Encode(object value) { return json.Serialize(value); }
        internal Dictionary<string,object> Decode(string value) { return Obj(json.DeserializeObject(value)); }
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
        internal string Submit(string op, string args) {
            var job = Obj(Request("/api/hub/jobs",new Dictionary<string,object>{{"operation",op},{"args",Decode(args)}})["job"]);
            string id = S(job,"id");
            if (!Hex(id,32)) throw new InvalidOperationException("Queue returned invalid ID; inspect history before resubmitting.");
            return id;
        }
    }
    internal sealed class Workspace : Form {
        private readonly HubClient hub;
        private readonly string root;
        private readonly Color background = Color.FromArgb(13,22,32), panel = Color.FromArgb(23,37,49), ink = Color.FromArgb(233,242,249), muted = Color.FromArgb(153,180,195), accent = Color.FromArgb(55,166,165);
        private readonly Label status = new Label();
        private readonly ComboBox operations = new ComboBox();
        private readonly TextBox arguments = new TextBox(), lookup = new TextBox(), detail = new TextBox();
        private readonly ListView history = new ListView();
        private readonly Button refresh = new Button(), submit = new Button(), next = new Button(), inspect = new Button();
        private string cursor = "", selected = "";
        private bool busy;
        internal Workspace(HubClient client,string approvedRoot) {
            hub = client; root = approvedRoot;
            Text = "OMEGA | Native compute workspace"; MinimumSize = new Size(1000,690); Size = new Size(1350,850);
            StartPosition = FormStartPosition.CenterScreen; BackColor = background; ForeColor = ink; Font = new Font("Segoe UI",10);
            var layout = new TableLayoutPanel { Dock = DockStyle.Fill, ColumnCount = 1, RowCount = 3, Padding = new Padding(22), BackColor = background };
            layout.RowStyles.Add(new RowStyle(SizeType.Absolute,112)); layout.RowStyles.Add(new RowStyle(SizeType.Percent,100)); layout.RowStyles.Add(new RowStyle(SizeType.Absolute,38));
            var header = new TableLayoutPanel { Dock = DockStyle.Fill, ColumnCount = 1, RowCount = 3 };
            header.RowStyles.Add(new RowStyle(SizeType.Absolute,38)); header.RowStyles.Add(new RowStyle(SizeType.Absolute,29)); header.RowStyles.Add(new RowStyle(SizeType.Absolute,35));
            header.Controls.Add(LabelText("OMEGA  /  LOCAL COMPUTE",21,ink),0,0);
            header.Controls.Add(LabelText("Native operator workspace  •  " + root,11,muted),0,1);
            status.Text = "Connecting to authenticated local Hub…"; status.Dock = DockStyle.Fill; status.ForeColor = accent; header.Controls.Add(status,0,2);
            layout.Controls.Add(header,0,0);
            var panes = new TableLayoutPanel { Dock=DockStyle.Fill, ColumnCount=2, RowCount=1 };
            panes.ColumnStyles.Add(new ColumnStyle(SizeType.Percent,37)); panes.ColumnStyles.Add(new ColumnStyle(SizeType.Percent,63));
            var left = new TableLayoutPanel { Dock=DockStyle.Fill, BackColor=panel, Padding=new Padding(16), ColumnCount=1, RowCount=6, Margin=new Padding(0,0,10,0) };
            left.RowStyles.Add(new RowStyle(SizeType.Absolute,42)); left.RowStyles.Add(new RowStyle(SizeType.Absolute,38)); left.RowStyles.Add(new RowStyle(SizeType.Absolute,58));
            left.RowStyles.Add(new RowStyle(SizeType.Percent,100)); left.RowStyles.Add(new RowStyle(SizeType.Absolute,46)); left.RowStyles.Add(new RowStyle(SizeType.Absolute,54));
            left.Controls.Add(LabelText("COMPUTE / ACTIONS",13,ink),0,0);
            operations.Dock=DockStyle.Fill; operations.DropDownStyle=ComboBoxStyle.DropDownList; operations.BackColor=background; operations.ForeColor=ink; operations.MaxDropDownItems=20; operations.SelectedIndexChanged += delegate { SetTemplate(); };
            left.Controls.Add(operations,0,1);
            var hint=LabelText("Edit the operation's JSON arguments. Paths are relative to the approved root. Server validation remains authoritative.",10,muted); left.Controls.Add(hint,0,2);
            StyleText(arguments,true); left.Controls.Add(arguments,0,3);
            StyleButton(submit,"Queue verified operation",true); submit.Click += async delegate { await Queue(); }; left.Controls.Add(submit,0,4);
            left.Controls.Add(LabelText("No automatic execution. Held operations remain held. Network and GPU proof are separate.",10,muted),0,5);
            panes.Controls.Add(left,0,0);
            var right = new TableLayoutPanel { Dock=DockStyle.Fill, BackColor=panel, Padding=new Padding(16), ColumnCount=1, RowCount=5, Margin=new Padding(10,0,0,0) };
            right.RowStyles.Add(new RowStyle(SizeType.Absolute,42)); right.RowStyles.Add(new RowStyle(SizeType.Absolute,42)); right.RowStyles.Add(new RowStyle(SizeType.Percent,45)); right.RowStyles.Add(new RowStyle(SizeType.Absolute,42)); right.RowStyles.Add(new RowStyle(SizeType.Percent,55));
            right.Controls.Add(LabelText("JOB HISTORY / EXACT RECEIPTS",13,ink),0,0);
            var buttons = new TableLayoutPanel { Dock=DockStyle.Fill, ColumnCount=2 };
            buttons.ColumnStyles.Add(new ColumnStyle(SizeType.Percent,50)); buttons.ColumnStyles.Add(new ColumnStyle(SizeType.Percent,50));
            StyleButton(refresh,"Refresh latest",false); refresh.Click += async delegate { await LoadPage(""); }; buttons.Controls.Add(refresh,0,0);
            StyleButton(next,"Older jobs",false); next.Click += async delegate { if (cursor!="") await LoadPage(cursor); }; buttons.Controls.Add(next,1,0);
            right.Controls.Add(buttons,0,1);
            history.Dock=DockStyle.Fill; history.View=View.Details; history.FullRowSelect=true; history.MultiSelect=false; history.HideSelection=false; history.BackColor=background; history.ForeColor=ink; history.BorderStyle=BorderStyle.None;
            history.Columns.Add("Operation",250); history.Columns.Add("State",105); history.Columns.Add("Job ID",245);
            history.SelectedIndexChanged += async delegate { if(history.SelectedItems.Count==1 && !busy) { lookup.Text=(string)history.SelectedItems[0].Tag; await ShowDetail(lookup.Text); } };
            right.Controls.Add(history,0,2);
            var search = new TableLayoutPanel { Dock=DockStyle.Fill, ColumnCount=2 };
            search.ColumnStyles.Add(new ColumnStyle(SizeType.Percent,72)); search.ColumnStyles.Add(new ColumnStyle(SizeType.Percent,28));
            StyleText(lookup,false); search.Controls.Add(lookup,0,0); StyleButton(inspect,"Inspect exact ID",false); inspect.Click += async delegate { await ShowDetail(lookup.Text.Trim()); }; search.Controls.Add(inspect,1,0); right.Controls.Add(search,0,3);
            StyleText(detail,true); detail.ReadOnly=true; right.Controls.Add(detail,0,4);
            panes.Controls.Add(right,1,0); layout.Controls.Add(panes,0,1);
            layout.Controls.Add(LabelText("R881 durable ledger  /  Local loopback only  /  No physical-PC, Canon or GPU acceptance implied",10,muted),0,2);
            Controls.Add(layout);
            Shown += async delegate { await LoadPage(""); };
            SetEnabled(false);
        }
        private Label LabelText(string text,float size,Color color) { return new Label { Text=text,Font=new Font("Segoe UI",size),ForeColor=color,Dock=DockStyle.Fill,TextAlign=ContentAlignment.MiddleLeft,AutoEllipsis=true }; }
        private void StyleButton(Button b,string text,bool primary) { b.Text=text; b.Dock=DockStyle.Fill; b.FlatStyle=FlatStyle.Flat; b.FlatAppearance.BorderSize=0; b.BackColor=primary?accent:Color.FromArgb(42,65,79); b.ForeColor=primary?background:ink; b.Cursor=Cursors.Hand; }
        private void StyleText(TextBox t,bool multi) { t.Dock=DockStyle.Fill; t.BackColor=background; t.ForeColor=ink; t.BorderStyle=BorderStyle.FixedSingle; t.Font=new Font("Consolas",10); t.Multiline=multi; if(multi){t.ScrollBars=ScrollBars.Both;t.WordWrap=false;} }
        private void SetEnabled(bool active) { refresh.Enabled=active; operations.Enabled=active; submit.Enabled=active && operations.Items.Count>0; inspect.Enabled=active; next.Enabled=active && cursor!=""; }
        private void SetTemplate() {
            string op=Convert.ToString(operations.SelectedItem);
            if(op=="HASH_TREE") arguments.Text="{\"path\":\".\"}";
            else if(op=="SPHERE_TENSOR_STEP") arguments.Text="{\"seeds\":[{\"cell\":0,\"lane\":0,\"mass\":4096}],\"steps\":4,\"cell_axis\":0,\"lane_axis\":1}";
            else if(op=="SPHERE_TENSOR_EXPORT") arguments.Text="{\"seeds\":[{\"cell\":0,\"lane\":0,\"mass\":4096}],\"steps\":4,\"cell_axis\":0,\"lane_axis\":1,\"destination\":\"checkpoint.csv\"}";
            else if(op=="SPHERE_TENSOR_VERIFY"||op=="SPHERE_TENSOR_AUDIT_LINEAGE") arguments.Text=hub.Encode(new Dictionary<string,object>{{"export_job_id",selected}});
            else if(op=="SPHERE_TENSOR_RENDER") arguments.Text=hub.Encode(new Dictionary<string,object>{{"export_job_id",selected},{"destination","projection.svg"}});
            else if(op=="SPHERE_TENSOR_CONTINUE") arguments.Text=hub.Encode(new Dictionary<string,object>{{"export_job_id",selected},{"destination","continued.csv"},{"steps",1},{"cell_axis",0},{"lane_axis",1}});
            else if(op=="SPHERE_CUDA_PROJECTION_VERIFY") arguments.Text=hub.Encode(new Dictionary<string,object>{{"render_job_id",selected}});
            else if(op=="HISTORICAL_V35_ATLAS_PREPARE") arguments.Text="{\"source\":\"OMEGA_COMPLETE_SYSTEM/delivery_runtime/LARGE_FILE_REASSEMBLY_MANIFEST.json\",\"destination\":\"data/v35/psc_finished_atlas.sqlite\"}";
            else if(op=="HISTORICAL_V35_CENSUS") arguments.Text="{\"source\":\"data/v35/psc_finished_atlas.sqlite\"}";
            else if(op=="HISTORICAL_V35_ATLAS_QUERY") arguments.Text="{\"source\":\"data/v35/psc_finished_atlas.sqlite\",\"term\":\"water\",\"domain\":\"\",\"gate\":\"\",\"cursor\":0,\"limit\":10}";
            else if(op=="CSV_STATS"||op=="VERIFY_LEDGER_SET"||op=="VERIFY_LEDGER_SPLIT"||op=="HISTORICAL_ZIP_AUDIT") arguments.Text="{\"source\":\"\"}";
            else if(op=="COPY_ARTIFACT") arguments.Text="{\"source\":\"\",\"destination\":\"\"}";
            else if(op=="LOCAL_INFER"||op=="LOCAL_CHAT") arguments.Text="{\"model\":\"\",\"prompt\":\"\",\"num_predict\":256}";
            else arguments.Text="{}";
        }
        private async Task Act(Func<Task> task) {
            if(busy)return; busy=true; SetEnabled(false); status.Text="Local request in progress…";
            try{await task();}catch(Exception e){status.Text="HELD  /  "+e.Message;}
            finally {busy=false; if(!IsDisposed)SetEnabled(true);}
        }
        private async Task LoadPage(string page) {
            await Act(async delegate {
                var snapshot=await Task.Run(()=>Tuple.Create(hub.Status(),hub.Operations(),hub.History(page)));
                if(IsDisposed)return;
                if(operations.Items.Count==0){operations.Items.AddRange(snapshot.Item2);operations.SelectedItem="HASH_TREE";}
                var rows=(object[])snapshot.Item3["jobs"];
                history.BeginUpdate();try{history.Items.Clear();foreach(var raw in rows){var job=HubClient.Obj(raw);var id=HubClient.S(job,"id");if(!HubClient.Hex(id,32))throw new InvalidOperationException("Invalid history identity.");var item=new ListViewItem(HubClient.S(job,"operation"));item.SubItems.Add(HubClient.S(job,"state"));item.SubItems.Add(id);item.Tag=id;if(HubClient.S(job,"state")=="HELD"||HubClient.S(job,"state")=="FAILED")item.ForeColor=Color.FromArgb(255,174,130);history.Items.Add(item);}}finally{history.EndUpdate();}
                cursor=HubClient.S(snapshot.Item3,"nextCursor");status.Text="AUTHENTICATED LOCAL HUB  /  "+HubClient.S(snapshot.Item1,"jobs")+" durable jobs  /  "+snapshot.Item2.Length+" operations";
                if(selected!=""){var job=await Task.Run(()=>hub.Detail(selected)); if(!IsDisposed)detail.Text=hub.Encode(job);}
            });
        }
        private async Task ShowDetail(string id) {
            await Act(async delegate { var job=await Task.Run(()=>hub.Detail(id));if(IsDisposed)return;selected=id;lookup.Text=id;detail.Text=hub.Encode(job);status.Text="EXACT JOB  /  "+HubClient.S(job,"state")+"  /  "+id; });
        }
        private async Task Queue() {
            string op=Convert.ToString(operations.SelectedItem),args=arguments.Text;
            if(String.IsNullOrWhiteSpace(op))return;
            try{hub.Decode(args);}catch(Exception){status.Text="HELD  /  arguments must be a JSON object.";return;}
            if(MessageBox.Show(this,"Submit "+op+" to the existing approved-root Hub?","Explicit operation confirmation",MessageBoxButtons.OKCancel,MessageBoxIcon.Question)!=DialogResult.OK)return;
            await Act(async delegate{string id=await Task.Run(()=>hub.Submit(op,args));if(IsDisposed)return;selected=id;lookup.Text=id;detail.Text=hub.Encode(await Task.Run(()=>hub.Detail(id)));status.Text="QUEUED  /  "+id+"  /  Refresh to inspect returned proof.";});
            if(!IsDisposed)await LoadPage("");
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