(function () {
  var root = document.getElementById("app") || document.body;

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // Ambient Liquid Orbs
  root.appendChild(el("div", "orb orb1"));
  root.appendChild(el("div", "orb orb2"));
  root.appendChild(el("div", "orb orb3"));

  // Cursor sheen tracker
  document.addEventListener("pointermove", function (e) {
    var items = document.querySelectorAll(".lg");
    for (var i = 0; i < items.length; i++) {
      var r = items[i].getBoundingClientRect();
      items[i].style.setProperty("--mx", (((e.clientX - r.left) / r.width) * 100) + "%");
      items[i].style.setProperty("--my", (((e.clientY - r.top) / r.height) * 100) + "%");
    }
  });

  // Profile State
  var profile = {
    name: localStorage.getItem("tntl_name") || "Player",
    pfp: localStorage.getItem("tntl_pfp") || ""
  };
  var prevView = "home";

  function drawAvatar(box, p) {
    box.innerHTML = "";
    if (p.pfp && p.pfp.indexOf("data:image") === 0) {
      var img = el("img");
      img.src = p.pfp;
      box.appendChild(img);
    } else if (p.pfp) {
      box.textContent = p.pfp;
    } else {
      box.textContent = (p.name || "P").charAt(0).toUpperCase();
    }
  }

  // Navbar
  var nav = el("div", "nav");
  var logo = el("div", "logo", "😂 TryNotToLaugh");
  var profilePill = el("button", "pill lg");
  profilePill.type = "button";
  var navAvatar = el("div", "avatar");
  var navName = el("span", "", profile.name);
  navName.style.fontWeight = "600";
  profilePill.appendChild(navAvatar);
  profilePill.appendChild(navName);
  nav.appendChild(logo);
  nav.appendChild(profilePill);
  root.appendChild(nav);

  // Views
  var homeView = el("div", "view home active");
  var profileView = el("div", "view");
  profileView.style.maxWidth = "500px";
  profileView.style.justifyContent = "center";
  var gameView = el("div", "view");
  gameView.style.gap = "1.25rem";

  var viewMap = { home: homeView, profile: profileView, game: gameView };
  var currentView = "home";
  function showView(name) {
    Object.keys(viewMap).forEach(function (k) { viewMap[k].classList.remove("active"); });
    viewMap[name].classList.add("active");
    currentView = name;
  }

  // --- HOME VIEW ---
  var heroWrap = el("div");
  heroWrap.appendChild(el("h1", "title", "Keep a Straight Face. Survive the Stage."));
  heroWrap.appendChild(el("p", "sub", "WebRTC camera & mic party game. One player takes the top stage—everyone below gets disqualified if they smile, laugh, or cover their camera."));
  homeView.appendChild(heroWrap);

  var bigGrid = el("div", "big-grid");

  var createBtn = el("button", "big-btn lg");
  createBtn.type = "button";
  createBtn.appendChild(el("span", "big-icon", "🎙️"));
  createBtn.appendChild(el("span", "big-title", "Create Room"));
  createBtn.appendChild(el("span", "big-desc", "Start a new stage & invite a friend"));

  var joinToggleBtn = el("button", "big-btn lg");
  joinToggleBtn.type = "button";
  joinToggleBtn.appendChild(el("span", "big-icon", "🚀"));
  joinToggleBtn.appendChild(el("span", "big-title", "Join Room"));
  joinToggleBtn.appendChild(el("span", "big-desc", "Paste an invite code to enter a game"));

  bigGrid.appendChild(createBtn);
  bigGrid.appendChild(joinToggleBtn);
  homeView.appendChild(bigGrid);

  var joinDrawer = el("div", "card-box lg");
  joinDrawer.style.display = "none";
  joinDrawer.style.width = "100%";
  joinDrawer.style.maxWidth = "520px";
  var joinInput = el("textarea", "inp");
  joinInput.rows = 3;
  joinInput.placeholder = "Paste Host Invite Code here...";
  var confirmJoinBtn = el("button", "g-btn lg tinted", "Enter Game Room");
  confirmJoinBtn.type = "button";
  joinDrawer.appendChild(joinInput);
  joinDrawer.appendChild(confirmJoinBtn);
  homeView.appendChild(joinDrawer);

  joinToggleBtn.onclick = function () {
    joinDrawer.style.display = joinDrawer.style.display === "none" ? "flex" : "none";
  };

  // --- PROFILE VIEW ---
  var pCard = el("div", "card-box lg");
  var pTop = el("div");
  pTop.style.display = "flex";
  pTop.style.justifyContent = "space-between";
  pTop.style.alignItems = "center";
  var backBtn = el("button", "g-btn lg", "← Back");
  backBtn.type = "button";
  pTop.appendChild(backBtn);
  pTop.appendChild(el("h2", "", "Your Profile"));
  var spacer = el("div");
  spacer.style.width = "70px";
  pTop.appendChild(spacer);
  pCard.appendChild(pTop);

  var pfpLarge = el("div", "pfp-lg");
  pCard.appendChild(pfpLarge);

  var pfpRow = el("div", "row");
  var fileInput = el("input");
  fileInput.type = "file";
  fileInput.accept = "image/*";
  fileInput.style.display = "none";
  var newPfpBtn = el("button", "g-btn lg", "📷 New PFP");
  newPfpBtn.type = "button";
  newPfpBtn.onclick = function () { fileInput.click(); };
  var resetPfpBtn = el("button", "g-btn lg", "Reset");
  resetPfpBtn.type = "button";
  pfpRow.appendChild(newPfpBtn);
  pfpRow.appendChild(fileInput);
  pfpRow.appendChild(resetPfpBtn);
  pCard.appendChild(pfpRow);

  var emojiRow = el("div", "row");
  ["😎", "🤡", "🗿", "🐸", "👾", "🦊"].forEach(function (em) {
    var eb = el("button", "emoji-btn lg", em);
    eb.type = "button";
    eb.onclick = function () {
      profile.pfp = em;
      drawAvatar(pfpLarge, profile);
    };
    emojiRow.appendChild(eb);
  });
  pCard.appendChild(emojiRow);

  var nameInput = el("input", "inp");
  nameInput.type = "text";
  nameInput.maxLength = 18;
  nameInput.placeholder = "Display Name";
  pCard.appendChild(nameInput);

  var saveProfileBtn = el("button", "g-btn lg tinted", "Save & Return");
  saveProfileBtn.type = "button";
  pCard.appendChild(saveProfileBtn);
  profileView.appendChild(pCard);

  function syncProfile() {
    navName.textContent = profile.name;
    drawAvatar(navAvatar, profile);
    drawAvatar(pfpLarge, profile);
    nameInput.value = profile.name;
    if (players.local) {
      players.local.name = profile.name + " (You)";
      players.local.pfp = profile.pfp;
      sendData({ type: "PROFILE", name: profile.name, pfp: profile.pfp });
      renderBoard();
    }
  }

  profilePill.onclick = function () {
    if (currentView !== "profile") prevView = currentView;
    showView("profile");
  };
  backBtn.onclick = function () { showView(prevView); };
  logo.onclick = function () { if (!localStream) showView("home"); };

  fileInput.onchange = function (e) {
    var f = e.target.files[0];
    if (!f) return;
    var r = new FileReader();
    r.onload = function () {
      var img = new Image();
      img.onload = function () {
        var c = document.createElement("canvas");
        c.width = 120; c.height = 120;
        c.getContext("2d").drawImage(img, 0, 0, 120, 120);
        profile.pfp = c.toDataURL("image/jpeg", 0.8);
        drawAvatar(pfpLarge, profile);
      };
      img.src = r.result;
    };
    r.readAsDataURL(f);
  };
  resetPfpBtn.onclick = function () { profile.pfp = ""; drawAvatar(pfpLarge, profile); };
  saveProfileBtn.onclick = function () {
    profile.name = nameInput.value.trim() || "Player";
    localStorage.setItem("tntl_name", profile.name);
    localStorage.setItem("tntl_pfp", profile.pfp);
    syncProfile();
    showView(prevView);
  };

  // --- GAME VIEW ---
  var topBar = el("div", "card-box lg");
  topBar.style.flexDirection = "row";
  topBar.style.justifyContent = "space-between";
  topBar.style.alignItems = "center";
  topBar.style.padding = "0.85rem 1.25rem";
  topBar.style.borderRadius = "20px";

  var statusPill = el("span", "", "● Camera & Laugh Sensors Active");
  statusPill.style.color = "#6ee7b7";
  statusPill.style.fontWeight = "700";
  statusPill.style.fontSize = "0.85rem";

  var topBtns = el("div", "row");
  var inviteToggleBtn = el("button", "g-btn lg", "🔗 Invite / Connect");
  inviteToggleBtn.type = "button";
  var resetRoundBtn = el("button", "g-btn lg danger", "Reset Eliminations");
  resetRoundBtn.type = "button";
  topBtns.appendChild(inviteToggleBtn);
  topBtns.appendChild(resetRoundBtn);
  topBar.appendChild(statusPill);
  topBar.appendChild(topBtns);
  gameView.appendChild(topBar);

  var rtcDrawer = el("div", "card-box lg");
  rtcDrawer.style.padding = "1.25rem";
  var hostArea = el("div");
  hostArea.style.display = "none";
  hostArea.appendChild(el("p", "", "1. Copy your Invite Code and send it to your friend:"));
  var hostOfferBox = el("textarea", "inp");
  hostOfferBox.rows = 2;
  hostOfferBox.readOnly = true;
  hostOfferBox.placeholder = "Generating invite code...";
  var copyOfferBtn = el("button", "g-btn lg tinted", "Copy Invite Code");
  copyOfferBtn.type = "button";
  copyOfferBtn.style.margin = "0.5rem 0";
  hostArea.appendChild(hostOfferBox);
  hostArea.appendChild(copyOfferBtn);
  hostArea.appendChild(el("p", "", "2. Paste your friend's Reply Code below:"));
  var hostAnswerInput = el("textarea", "inp");
  hostAnswerInput.rows = 2;
  hostAnswerInput.placeholder = "Paste friend's reply code...";
  var acceptAnswerBtn = el("button", "g-btn lg tinted", "Connect Friend");
  acceptAnswerBtn.type = "button";
  acceptAnswerBtn.style.marginTop = "0.5rem";
  hostArea.appendChild(hostAnswerInput);
  hostArea.appendChild(acceptAnswerBtn);

  var guestArea = el("div");
  guestArea.style.display = "none";
  guestArea.appendChild(el("p", "", "Copy this Reply Code and send it back to the host:"));
  var guestAnswerBox = el("textarea", "inp");
  guestAnswerBox.rows = 2;
  guestAnswerBox.readOnly = true;
  var copyReplyBtn = el("button", "g-btn lg tinted", "Copy Reply Code");
  copyReplyBtn.type = "button";
  copyReplyBtn.style.marginTop = "0.5rem";
  guestArea.appendChild(guestAnswerBox);
  guestArea.appendChild(copyReplyBtn);

  rtcDrawer.appendChild(hostArea);
  rtcDrawer.appendChild(guestArea);
  gameView.appendChild(rtcDrawer);

  inviteToggleBtn.onclick = function () {
rtcDrawer.style.display = rtcDrawer.style.display === "none" ? "flex" : "none";
};
var stageBox = el("div", "stage-box lg");
var stageTitle = el("div", "", "🎤 ON STAGE — MAKE THEM LAUGH (IMMUNE)");
stageTitle.style.color = "#fcd34d";
stageTitle.style.fontWeight = "800";
stageTitle.style.fontSize = "0.85rem";
stageTitle.style.marginBottom = "0.75rem";
var stageSlot = el("div", "stage-slot");
stageBox.appendChild(stageTitle);
stageBox.appendChild(stageSlot);
gameView.appendChild(stageBox);
var cLabel = el("div", "", "😐 CONTESTANTS — SMILE, LAUGH, OR BLACK SCREEN = DISQUALIFIED");
cLabel.style.fontSize = "0.82rem";
cLabel.style.color = "var(--muted)";
cLabel.style.fontWeight = "700";
gameView.appendChild(cLabel);
var cGrid = el("div", "grid");
gameView.appendChild(cGrid);
var sensorCanvas = el("canvas");
sensorCanvas.width = 80;
sensorCanvas.height = 60;
sensorCanvas.style.display = "none";
root.appendChild(sensorCanvas);
root.appendChild(homeView);
root.appendChild(profileView);
root.appendChild(gameView);
// --- WebRTC & Sensor Logic ---
var localStream = null, pc = null, dc = null;
var stageOwner = "local", isEliminated = false, elimReason = "", blackFrames = 0, prevFrame = null;
var players = { local: null, remote: null };
syncProfile();
async function initMedia() {
if (localStream) return localStream;
localStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
players.local = { name: profile.name + " (You)", pfp: profile.pfp, stream: localStream, eliminated: false, reason: "" };
return localStream;
}
function setupPC() {
pc = new RTCPeerConnection({ iceServers: [{ urls: "stun:google.com" }] });
localStream.getTracks().forEach(function (t) { pc.addTrack(t, localStream); });
pc.ontrack = function (e) {
if (!players.remote) players.remote = { name: "Friend", pfp: "", stream: e.streams[0], eliminated: false, reason: "" };
else players.remote.stream = e.streams[0];
renderBoard();
};
pc.ondatachannel = function (e) { bindDC(e.channel); };
}
function bindDC(ch) {
dc = ch;
dc.onopen = function () {
sendData({ type: "PROFILE", name: profile.name, pfp: profile.pfp, stage: stageOwner === "local" ? "remote" : "local" });
};
dc.onmessage = function (e) {
var m = JSON.parse(e.data);
if (m.type === "PROFILE" && players.remote) {
players.remote.name = m.name; players.remote.pfp = m.pfp;
if (m.stage) stageOwner = m.stage;
renderBoard();
}
if (m.type === "STAGE") { stageOwner = m.target === "local" ? "remote" : "local"; if (stageOwner === "local") resetSelf(); renderBoard(); }
if (m.type === "DQ" && players.remote) { players.remote.eliminated = true; players.remote.reason = m.reason; renderBoard(); }
if (m.type === "RESET") { resetSelf(); if (players.remote) { players.remote.eliminated = false; players.remote.reason = ""; } renderBoard(); }
};
}
function sendData(o) { if (dc && dc.readyState === "open") dc.send(JSON.stringify(o)); }
createBtn.onclick = async function () {
try {
await initMedia();
stageOwner = "local";
showView("game");
hostArea.style.display = "block";
renderBoard();
startSensors();
setupPC();
bindDC(pc.createDataChannel("game"));
var offer = await pc.createOffer();
await pc.setLocalDescription(offer);
pc.onicecandidate = function (e) {
if (!e.candidate) hostOfferBox.value = btoa(JSON.stringify(pc.localDescription));
};
} catch (err) { alert("Camera & mic permission is required to play."); }
};
copyOfferBtn.onclick = function () { navigator.clipboard.writeText(hostOfferBox.value); copyOfferBtn.textContent = "Copied!"; };
acceptAnswerBtn.onclick = async function () {
try {
await pc.setRemoteDescription(JSON.parse(atob(hostAnswerInput.value.trim())));
rtcDrawer.style.display = "none";
} catch (err) { alert("Invalid Reply Code."); }
};
confirmJoinBtn.onclick = async function () {
var raw = joinInput.value.trim();
if (!raw) return alert("Paste the host's invite code first.");
try {
await initMedia();
stageOwner = "remote";
showView("game");
guestArea.style.display = "block";
renderBoard();
startSensors();
setupPC();
await pc.setRemoteDescription(JSON.parse(atob(raw)));
var ans = await pc.createAnswer();
await pc.setLocalDescription(ans);
pc.onicecandidate = function (e) {
if (!e.candidate) guestAnswerBox.value = btoa(JSON.stringify(pc.localDescription));
};
} catch (err) { alert("Could not join room. Check invite code and camera permissions."); }
};
copyReplyBtn.onclick = function () { navigator.clipboard.writeText(guestAnswerBox.value); copyReplyBtn.textContent = "Copied!"; };
resetRoundBtn.onclick = function () {
resetSelf();
if (players.remote) { players.remote.eliminated = false; players.remote.reason = ""; }
sendData({ type: "RESET" });
renderBoard();
};
function eliminateSelf(reason) {
if (isEliminated || stageOwner === "local") return;
isEliminated = true; elimReason = reason;
if (players.local) { players.local.eliminated = true; players.local.reason = reason; }
sendData({ type: "DQ", reason: reason });
renderBoard();
}
function resetSelf() {
isEliminated = false; elimReason = ""; blackFrames = 0;
if (players.local) { players.local.eliminated = false; players.local.reason = ""; }
}
function renderBoard() {
stageSlot.innerHTML = "";
cGrid.innerHTML = "";
["local", "remote"].forEach(function (k) {
var p = players[k];
if (!p) return;
var onStage = stageOwner === k;
var card = el("div", "vcard" + (p.eliminated && !onStage ? " out" : ""));
var vid = el("video");
vid.autoplay = true; vid.playsInline = true;
if (k === "local") { vid.muted = true; vid.id = "localVid"; }
if (p.stream) vid.srcObject = p.stream;
card.appendChild(vid);
if (k === "local" && !onStage) {
var m = el("div", "meter");
var mf = el("div", "meter-fill");
mf.id = "laughFill";
m.appendChild(mf);
card.appendChild(m);
}
if (!onStage) {
var sb = el("button", "stage-btn lg", "🎤 Take Stage");
sb.type = "button";
sb.onclick = function () {
stageOwner = k;
if (k === "local") resetSelf();
sendData({ type: "STAGE", target: k });
renderBoard();
};
card.appendChild(sb);
}
var info = el("div", "v-info");
var left = el("div");
left.style.display = "flex"; left.style.alignItems = "center"; left.style.gap = "0.45rem";
var mp = el("span", "avatar");
mp.style.width = "22px"; mp.style.height = "22px"; mp.style.fontSize = "0.7rem";
drawAvatar(mp, p);
left.appendChild(mp);
left.appendChild(el("span", "", p.name));
info.appendChild(left);
info.appendChild(el("span", "", onStage ? "⭐ STAGE" : p.eliminated ? "❌ OUT" : "😐 IN"));
card.appendChild(info);
if (p.eliminated && !onStage) {
var dq = el("div", "dq");
dq.appendChild(el("div", "", "DISQUALIFIED"));
var subDq = el("div", "", p.reason);
subDq.style.fontSize = "0.85rem"; subDq.style.fontWeight = "500"; subDq.style.marginTop = "0.3rem";
dq.appendChild(subDq);
card.appendChild(dq);
}
if (onStage) stageSlot.appendChild(card);
else cGrid.appendChild(card);
});
}
function startSensors() {
var ctx = sensorCanvas.getContext("2d", { willReadFrequently: true });
var actx = new (window.AudioContext || window.webkitAudioContext)();
var src = actx.createMediaStreamSource(localStream);
var analyser = actx.createAnalyser();
analyser.fftSize = 256;
src.connect(analyser);
var adata = new Uint8Array(analyser.frequencyBinCount);
function tick() {
var v = document.getElementById("localVid");
if (v && v.readyState >= 2 && stageOwner !== "local" && !isEliminated) {
ctx.drawImage(v, 0, 0, 80, 60);
var d = ctx.getImageData(0, 0, 80, 60).data;
var bSum = 0;
for (var i = 0; i < d.length; i += 4) bSum += (d[i] + d[i+1] + d[i+2]) / 3;
if ((bSum / 4800) < 14) {
blackFrames++;
if (blackFrames > 25) eliminateSelf("Camera went black or covered!");
} else { blackFrames = 0; }
var motion = 0;
if (prevFrame) {
for (var y = 18; y < 48; y++) {
for (var x = 24; x < 56; x++) {
var idx = (y * 80 + x) * 4;
if (Math.abs(d[idx] - prevFrame[idx]) > 28) motion++;
}
}
}
prevFrame = new Uint8ClampedArray(d);
analyser.getByteFrequencyData(adata);
var vSum = 0;
for (var j = 0; j < adata.length; j++) vSum += adata[j];
var combined = Math.min(100, Math.round((motion / 140) * 65 + ((vSum / adata.length) / 45) * 60));
var fill = document.getElementById("laughFill");
if (fill) {
fill.style.width = combined + "%";
fill.style.background = combined > 75 ? "#ef4444" : combined > 45 ? "#f59e0b" : "#10b981";
}
if (combined >= 92) eliminateSelf("Caught smiling or laughing!");
}
requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
}
})();
