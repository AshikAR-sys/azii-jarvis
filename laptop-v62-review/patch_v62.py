"""Reproducible v6.1 -> cinematic review patch. Do not overwrite a running install."""
from pathlib import Path
import sys, re
root=Path(sys.argv[1] if len(sys.argv)>1 else 'upgrade')
f=root/'jarvis_laptop.py'
s=f.read_text(encoding='utf-8')
def sub(old,new):
 global s
 if s.count(old)!=1: raise RuntimeError(f'Unexpected source match count {s.count(old)}: {old[:65]}')
 s=s.replace(old,new,1)
sub('LAPTOP_VERSION = "6.1"','LAPTOP_VERSION = "6.2"')
# Local activity record: never copy raw prompt, file contents or secrets to a new log.
sub('def handle_chat(message, confirmed=False):', '''_LAST_ACTIVITY_LOCK = threading.Lock()

def last_activity_request(message):
    t = str(message or "").lower().strip(" .?!")
    return bool(re.fullmatch(r"(?:last(?:-?la| ah)? (?:enna|en(a|na)) (?:panna|panne|panninen|pannina|pannu)|(?:nee |na |naan )?last(?:-?la)? enna pann(?:a|e|om|inen)|what (?:did (?:i|you|we) (?:do last|last do)|was (?:our|my|your) last (?:task|action|activity))|last task|last activity|கடைசியா என்ன பண்ண|லாஸ்ட்டா என்ன பண்ண|லாஸ்டா என்ன பண்ண)", t))

def last_activity_reply():
    row = load_json(ensure_work() / "last_activity.json", {})
    if not isinstance(row, dict) or not row.get("labels"):
        return "Ashik, last completed local task record illa. Guess panna maaten."
    stamp = datetime.fromtimestamp(row["ts"]).strftime("%d %b %H:%M")
    return "Ashik, " + stamp + " last local task record: " + "; ".join(row["labels"]) + ". Idhu saved completion record; current app status illa."

def record_last_activity(result, state):
    if state != "success" or not result.get("verified") or result.get("provider") != "local":
        return
    # Only explicit non-generic successful steps; skip all text details.
    safe = {"local", "action", "laptop", "desktop", "control", "system", "file", "app", "tool"}
    labels = []
    for step in steps_snapshot():
        label = str(step.get("label", "")).strip()
        if step.get("status") == "done" and step.get("kind") in safe and label and not is_secret_text(label) and not re.search(r"(?i)key|token|email|clipboard|read|summari|file|type", label) and label != "Mudinjichu":
            labels.append(label[:100])
    plan = result.get("plan")
    if isinstance(plan, dict):
        intent = str(plan.get("intent", ""))
        allowed = {"open_folder": "Folder open request accepted", "latest_downloads": "Checked latest Downloads", "system_metrics": "Checked system metrics", "security_status":"Checked Windows Security", "network_diag":"Checked network", "brave_search":"Opened browser search", "build_website":"Built local website", "performance_mode":"Changed performance setting"}
        label = allowed.get(intent)
        if label:
            args = plan.get("args") or {}
            if intent == "open_folder" and args.get("folder") in {"Downloads","Documents","Desktop","Pictures","Music","Videos"}:
                label += ": " + args["folder"]
            labels = [label]
    if labels:
        try:
            with _LAST_ACTIVITY_LOCK:
                path=ensure_work() / "last_activity.json"
                tmp=path.with_suffix(".tmp")
                save_json(tmp, {"labels": labels[-5:], "ts": int(time.time())})
                os.replace(tmp,path)
        except (OSError, TypeError, ValueError):
            pass

def handle_chat(message, confirmed=False):''')
# Need datetime imported? baseline uses datetime class.
sub('    STOP.clear(); step_reset()\n    try:\n        result = dict(_handle_chat_inner(message, confirmed))','    STOP.clear(); step_reset()\n    if not confirmed and last_activity_request(message):\n        return _with_steps({"reply": last_activity_reply(), "provider": "local-memory"}, "success")\n    try:\n        result = dict(_handle_chat_inner(message, confirmed))')
sub('    if state == "success":\n        step_add("local", "Mudinjichu", "done")','    record_last_activity(result, state)\n    if state == "success":\n        step_add("local", "Mudinjichu", "done")')
# Existing shadow clap collector replaced by one guarded stream with RMS and live frequency bins.
a=s.index('async function startClap(){try{'); b=s.index('function toggleClap()',a)
s=s[:a]+'''var clapStarting=false,clapEpoch=0,clapAbove=false;
async function startClap(){
 if(clapOn||clapStarting)return;
 clapStarting=true;var epoch=++clapEpoch;
 try{
  var stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:false}});
  if(epoch!==clapEpoch){stream.getTracks().forEach(t=>t.stop());return}
  clapStream=stream;var AC=window.AudioContext||window.webkitAudioContext;
  if(!AC)throw Error("Audio analyser not supported");
  clapAudio=new AC();await clapAudio.resume();
  if(epoch!==clapEpoch)return;
  var an=clapAudio.createAnalyser();an.fftSize=1024;clapAudio.createMediaStreamSource(stream).connect(an);
  var buf=new Float32Array(an.fftSize),bins=new Uint8Array(an.frequencyBinCount);
  clapOn=true;clapFirst=0;clapAbove=false;
  clapUi("Mic analyser active; double clap or Hi Zoha.");
  clapTimer=setInterval(function(){
   an.getFloatTimeDomainData(buf);an.getByteFrequencyData(bins);
   var peak=0,sum=0;for(var i=0;i<buf.length;i++){peak=Math.max(peak,Math.abs(buf[i]));sum+=buf[i]*buf[i]}
   var rms=Math.sqrt(sum/buf.length);window.__zohaMicLevel=rms;window.__zohaMicBins=bins;
   if(wakeMode!=="wake"||zohaSpeakingNow||clapBusy){clapFirst=0;clapAbove=false;return}
   var sens=Math.min(.8,Math.max(.15,Number(localStorage.getItem("zoha_clap_sensitivity"))||.34));
   var threshold=Math.max(sens,clapBase*7),high=peak>threshold&&peak>rms*2.8;
   var now=Date.now();
   if(high&&!clapAbove&&now-clapLastPeak>180){
    clapLastPeak=now;if(clapFirst&&now-clapFirst<950){clapFirst=0;onDoubleClap()}else clapFirst=now;
   }
   if(!high)clapBase=clapBase*.96+peak*.04;
   clapAbove=high;
  },48);
 }catch(e){if(epoch===clapEpoch){stopClap();clapUi("Microphone unavailable; allow access or use text.")}}
 finally{if(epoch===clapEpoch)clapStarting=false}
}
function stopClap(){
 ++clapEpoch;clapStarting=false;clapOn=false;clearInterval(clapTimer);clapTimer=null;
 if(clapStream)clapStream.getTracks().forEach(t=>t.stop());clapStream=null;
 if(clapAudio)clapAudio.close().catch(()=>{});clapAudio=null;
 window.__zohaMicLevel=0;window.__zohaMicBins=null;clapUi("Mic analyser off");
}
'''+s[b:]
# explicit sleep handling, maintain standby recognizer; actual command lifetime until sleep.
sub("async function runVoiceCommand(cmd,alreadyGated){clearTimeout(wakeCommandTimer);","""async function runVoiceCommand(cmd,alreadyGated){clearTimeout(wakeCommandTimer);
if(/^(sleep|go to sleep|thoongu|thoongiko|தூங்கு|bye zoha)[.! ]*$/i.test(cmd.trim())){
 convoActive=false;wakeMode='wake';setOrbState('idle');wakeStatus('Standby · Hi Zoha or double clap');stopWakeRec();startWakeRec();return;
}""")
sub("if(convoActive&&convoMisses<6){","if(convoActive){")
sub("wakeMode='speaking';stopWakeRec();\nif(heardText)","wakeMode='speaking';stopWakeRec();window.focus();fetch('/api/raise-zoha',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}).catch(()=>{});document.body.dataset.zohaWake='active';\nif(heardText)")
sub("wakeResumeArmed=false;if(!keepPref)setWakePref(false);","wakeResumeArmed=false;if(!keepPref)setWakePref(false);stopClap();")
# Speak only until actual event ending; word boundaries indicate timing, not amplitude.
sub("if(typeof callMuted!=='undefined'&&callMuted)return Promise.resolve();","if(typeof callMuted!=='undefined'&&callMuted){zohaSpeakingNow=false;return Promise.resolve();}")
sub("if(!('speechSynthesis' in window)){resolve();return}","if(!('speechSynthesis' in window)){zohaSpeakingNow=false;resolve();return}")
sub("u.onend=finish;\nu.onerror=function(e){finish()}; /* interrupted/canceled-na ignore, adutha step pogum */\nspeechSynthesis.speak(u);\ntimer=setTimeout(finish,Math.min(20000,2500+chunk.length*110));","""let boundaryTimer=0;
function endVoice(){clearTimeout(boundaryTimer);document.documentElement.style.setProperty('--tts-level','0');finish()}
u.onboundary=function(){document.documentElement.style.setProperty('--tts-level','.8');clearTimeout(boundaryTimer);boundaryTimer=setTimeout(()=>document.documentElement.style.setProperty('--tts-level','0'),110)};
u.onend=endVoice;
u.onerror=function(){clearTimeout(boundaryTimer);document.documentElement.style.setProperty('--tts-level','0');zohaSpeakingNow=false;zohaSpeakingText='';if(typeof wakeMode!=='undefined'&&wakeMode==='barge')wakeMode='wake';resolve()};
speechSynthesis.speak(u);""")
# Remove competing legacy control scripts. Keep existing markup/control definitions.
a=s.index('<script>\n(function(){\n"use strict";\nvar body=document.body;body.classList.add("zoha-clean");')
b=s.index('<!-- zoha55 REFERENCE STAGE:',a)
s=s[:a]+s[b:]
# Restore only the dedicated Zoha window. SetForegroundWindow may be denied by Windows focus policy.
sub('def main():', """def raise_zoha_window():
    if not is_windows():
        return {"ok": False, "reason": "Windows unavailable"}
    u = ctypes.windll.user32
    from ctypes import wintypes
    callback_type = ctypes.WINFUNCTYPE(wintypes.BOOL, wintypes.HWND, wintypes.LPARAM)
    matches = []
    @callback_type
    def visit(hwnd, _):
        title = ctypes.create_unicode_buffer(256)
        cls = ctypes.create_unicode_buffer(128)
        u.GetWindowTextW(hwnd, title, len(title))
        u.GetClassNameW(hwnd, cls, len(cls))
        if title.value.startswith("Azii Zoha Laptop") and cls.value == "Chrome_WidgetWin_1":
            matches.append(hwnd)
        return True
    u.EnumWindows(visit, 0)
    if not matches:
        return {"ok": False, "reason": "Zoha window not found"}
    hwnd = matches[0]
    u.ShowWindow(hwnd, 9)
    raised = bool(u.SetForegroundWindow(hwnd))
    return {"ok": raised, "reason": "foreground requested" if raised else "Windows focus policy refused"}

def open_zoha_window(url):
    if is_windows():
        for env, rel in (("PROGRAMFILES(X86)", "Microsoft/Edge/Application/msedge.exe"),
                         ("PROGRAMFILES", "Google/Chrome/Application/chrome.exe"),
                         ("LOCALAPPDATA", "Google/Chrome/Application/chrome.exe"),
                         ("PROGRAMFILES", "Microsoft/Edge/Application/msedge.exe")):
            base = os.environ.get(env)
            exe = Path(base) / rel if base else None
            if exe and exe.is_file():
                subprocess.Popen([str(exe), "--app=" + url])
                return
    webbrowser.open(url)

def main():""")
sub('threading.Timer(1, lambda: webbrowser.open(f"http://127.0.0.1:{port}")).start()', 'threading.Timer(1, lambda: open_zoha_window(f"http://127.0.0.1:{port}")).start()')
sub('            if path == "/api/config":\n                c = config()','            if path == "/api/raise-zoha":\n                host = self.headers.get("Host", "")\n                if not self._is_loopback() or self.headers.get("Origin") != "http://" + host or not host.startswith("127.0.0.1:"):\n                    self.send_data({"ok": False, "reason": "Local Zoha origin required"}, code=403)\n                    return\n                self.send_data(raise_zoha_window())\n            elif path == "/api/config":\n                c = config()')
# Metrics HUD does not need a top-process enumeration every refresh.
sub('                            "metrics": system_metrics(),', '                            "metrics": system_metrics(top_processes="light=1" not in self.path),')
# Avoid rendering previous hidden scene.
sub('function reelLoop(ts){reelRaf=requestAnimationFrame(reelLoop);','function reelLoop(ts){if(document.getElementById("z55")){reelRaf=null;return;}reelRaf=requestAnimationFrame(reelLoop);')
# Replace old stage JS with new live stage; no photo layer.
a=s.index('<script>\n(function(){\n"use strict";\nvar CFG=window.Z55CFG||{};')
b=s.index('</body></html>"""',a)
s=s[:a]+(root/'zoha_stage.html').read_text(encoding='utf-8')+s[b:]
f.write_text(s,encoding='utf-8')
(root/'start.bat').write_text((root/'start.bat').read_text().replace('v6.1','v6.2 review'),encoding='utf-8')
