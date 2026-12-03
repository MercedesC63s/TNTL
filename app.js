(function () {
  var root = document.getElementById("app") || document.body;

  // Secret Mod Board Trigger ("1234567890") & 6-Digit PIN ("999999")
  var SECRET_SEQ = "1234567890";
  var MOD_PIN = "999999";

  // Encoded URLs so nothing gets altered when copying
  var peerCdnUrl = String.fromCharCode(
    104,116,116,112,115,58,47,47,99,100,110,46,106,115,100,101,108,105,118,114,46,110,101,116,47,110,112,109,47,112,101,101,114,106,115,64,49,46,53,46,52,47,100,105,115,116,47,112,101,101,114,106,115,46,109,105,110,46,106,115
  );
  var visionCdnUrl = String.fromCharCode(
    104,116,116,112,115,58,47,47,99,100,110,46,106,115,100,101,108,105,118,114,46,110,101,116,47,110,112,109,47,64,109,101,100,105,97,112,105,112,101,47,116,97,115,107,115,45,118,105,115,105,111,110,64,48,46,49,48,46,49,52,47,43,101,115,109
  );
  var wasmBaseUrl = String.fromCharCode(
    104,116,116,112,115,58,47,47,99,100,110,46,106,115,100,101,108,105,118,114,46,110,101,116,47,110,112,109,47,64,109,101,100,105,97,112,105,112,101,47,116,97,115,107,115,45,115,105,111,110,64,48,46,49,48,46,49,52,47,119,97,115,109
  );
  var faceModelUrl = String.fromCharCode(
    104,116,116,112,115,58,47,47,115,116,111,114,97,103,101,46,103,111,111,103,108,101,97,112,105,115,46,99,111,109,47,109,101,100,105,97,112,105,112,101,45,109,111,100,101,108,115,47,102,97,99,101,95,108,97,110,100,109,97,114,107,101,114,47,102,97,99,101,95,108,97,110,100,109,97,114,107,101,114,47,102,108,111,97,116,49,54,47,49,47,102,97,99,101,95,108,97,110,100,109,97,114,107,101,114,46,116,97,115,107
  );
  var handModelUrl = String.fromCharCode(
    104,116,116,112,115,58,47,47,115,116,111,114,97,103,101,46,103,111,111,103,108,101,97,112,105,115,46,99,111,109,47,109,101,100,105,97,112,105,112,101,45,109,111,100,101,108,115,47,104,97,110,100,95,108,97,110,100,109,97,114,107,101,114,47,104,97,110,100,95,108,97,110,100,109,97,114,107,101,114,47,102,108,111,97,116,49,54,47,49,47,104,97,110,100,95,108,97,110,100,109,97,114,107,101,114,46,116,97,115,107
  );

  // Encoded STUN/TURN URLs
  var stun1 = String.fromCharCode(115,116,117,110,58,115,116,117,110,46,108,46,103,111,111,103,108,101,46,99,111,109,58,49,57,51,48,50);
  var stun2 = String.fromCharCode(115,116,117,110,58,115,116,117,110,49,46,108,46,103,111,111,103,108,101,46,99,111,109,58,49,57,51,48,50);
  var stun3 = String.fromCharCode(115,116,117,110,58,115,116,117,110,46,99,108,111,117,100,102,108,97,114,101,46,99,111,109,58,51,52,55,56);
  var turn1 = String.fromCharCode(116,117,114,110,58,111,112,101,110,114,101,108,97,121,46,109,101,116,101,114,101,100,46,99,97,58,56,48);
  var turn2 = String.fromCharCode(116,117,114,110,58,111,112,101,110,114,101,108,97,121,46,109,101,116,101,114,101,100,46,99,97,58,52,52,51);

  var rtcConfig = {
    iceServers: new Array(
      { urls: stun1 },
      { urls: stun2 },
      { urls: stun3 },
      { urls: turn1, username: "openrelayproject", credential: "openrelayproject" },
      { urls: turn2, username: "openrelayproject", credential: "openrelayproject" }
    ),
    iceCandidatePoolSize: 10
  };

  var peerLoadPromise = null;
  function ensurePeerLoaded() {
    if (window.Peer) return Promise.resolve(window.Peer);
    if (peerLoadPromise) return peerLoadPromise;

    peerLoadPromise = new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = peerCdnUrl;
      s.onload = function () {
        if (window.Peer) resolve(window.Peer);
        else {
          peerLoadPromise = null;
          reject(new Error("Peer missing"));
        }
      };
      s.onerror = function () {
        peerLoadPromise = null;
        reject(new Error("Peer load error"));
      };
      document.head.appendChild(s);
    });

    return peerLoadPromise;
  }
  ensurePeerLoaded().catch(function () {});

  var faceLandmarker = null;
  var handLandmarker = null;
  var faceAiReady = false;
  var handAiReady = false;

  async function initVisionAI() {
    try {
      var visionMod = await import(visionCdnUrl);
      var fileset = await visionMod.FilesetResolver.forVisionTasks(wasmBaseUrl);

      faceLandmarker = await visionMod.FaceLandmarker.createFromOptions(fileset, {
        baseOptions: {
          modelAssetPath: faceModelUrl,
          delegate: "GPU"
        },
        outputFaceBlendshapes: true,
        runningMode: "VIDEO",
        numFaces: 1
      });
      faceAiReady = true;

      handLandmarker = await visionMod.HandLandmarker.createFromOptions(fileset, {
        baseOptions: {
          modelAssetPath: handModelUrl,
          delegate: "GPU"
        },
        runningMode: "VIDEO",
        numHands: 2
      });
      handAiReady = true;
    } catch (err) {
      faceAiReady = false;
      handAiReady = false;
    }
  }
  initVisionAI();

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  root.appendChild(el("div", "orb orb1"));
  root.appendChild(el("div", "orb orb2"));
  root.appendChild(el("div", "orb orb3"));

  document.addEventListener("pointermove", function (e) {
    var items = document.querySelectorAll(".lg");
    for (var i = 0; i < items.length; i++) {
      var item = items.item(i);
      var r = item.getBoundingClientRect();
      item.style.setProperty("--mx", (((e.clientX - r.left) / r.width) * 100) + "%");
      item.style.setProperty("--my", (((e.clientY - r.top) / r.height) * 100) + "%");
    }
  });

  function generateRandomName() {
    var adj = new Array("Silent", "Stoic", "Chill", "Stone", "Sneaky", "Cosmic", "Frosty", "Swift", "Shadow", "Iron");
    var noun = new Array("Fox", "Panda", "Falcon", "Otter", "Tiger", "Koala", "Wolf", "Lynx", "Badger", "Viper");
    var a = adj.at(Math.floor(Math.random() * adj.length));
    var n = noun.at(Math.floor(Math.random() * noun.length));
    var num = Math.floor(10 + Math.random() * 89);
    return a + n + num;
  }

  var savedName = localStorage.getItem("tntl_name");
  if (!savedName) {
    savedName = generateRandomName();
    localStorage.setItem("tntl_name", savedName);
  }
  var profile = {
    name: savedName,
    pfp: localStorage.getItem("tntl_pfp") || "",
    score: parseInt(localStorage.getItem("tntl_score") || "0", 10)
  };
  var prevView = "home";

  function saveProfileToDisk() {
    localStorage.setItem("tntl_name", profile.name);
    localStorage.setItem("tntl_pfp", profile.pfp);
    localStorage.setItem("tntl_score", String(profile.score));
  }

  function drawAvatar(box, p) {
    box.innerHTML = "";
    if (p.pfp && p.pfp.indexOf("data:image") === 0) {
      var img = el("img");
      img.src = p.pfp;
      box.appendChild(img);
    } else if (p.pfp) {
      box.textContent = p.pfp;
    } else {
      box.textContent = (p.name || "S").charAt(0).toUpperCase();
    }
  }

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

  var homeView = el("div", "view home active");
  var profileView = el("div", "view");
  profileView.style.maxWidth = "500px";
  profileView.style.justifyContent = "center";

  var lobbyView = el("div", "view");
  lobbyView.style.maxWidth = "640px";
  lobbyView.style.justifyContent = "center";
  lobbyView.style.gap = "1.25rem";

  var gameView = el("div", "view");
  gameView.style.gap = "1.25rem";

  var resultsView = el("div", "view");
  resultsView.style.maxWidth = "640px";
  resultsView.style.justifyContent = "center";
  resultsView.style.gap = "1.25rem";

  var currentView = "home";
  function showView(name) {
    homeView.classList.remove("active");
    profileView.classList.remove("active");
    lobbyView.classList.remove("active");
    gameView.classList.remove("active");
    resultsView.classList.remove("active");
    if (name === "home") homeView.classList.add("active");
    if (name === "profile") profileView.classList.add("active");
    if (name === "lobby") lobbyView.classList.add("active");
    if (name === "game") gameView.classList.add("active");
    if (name === "results") resultsView.classList.add("active");
    currentView = name;
  }

  // --- 1. HOME VIEW ---
  var heroWrap = el("div");
  heroWrap.appendChild(el("h1", "title", "Keep a Straight Face. Survive 10 Rounds."));
  heroWrap.appendChild(el("p", "sub", "10 rounds • 1:30 per round • Smile, cover your face, or leave frame = disqualified."));
  homeView.appendChild(heroWrap);

  var bigGrid = el("div", "big-grid");

  var createBtn = el("button", "big-btn lg");
  createBtn.type = "button";
  createBtn.appendChild(el("span", "big-icon", "🎙️"));
  var createTitle = el("span", "big-title", "Create Room");
  createBtn.appendChild(createTitle);
  createBtn.appendChild(el("span", "big-desc", "Enable mic & camera and host a 5-digit room"));

  var joinToggleBtn = el("button", "big-btn lg");
  joinToggleBtn.type = "button";
  joinToggleBtn.appendChild(el("span", "big-icon", "🚀"));
  joinToggleBtn.appendChild(el("span", "big-title", "Join Room"));
  joinToggleBtn.appendChild(el("span", "big-desc", "Enter a 5-digit room code to join"));

  bigGrid.appendChild(createBtn);
  bigGrid.appendChild(joinToggleBtn);
  homeView.appendChild(bigGrid);

  var joinDrawer = el("div", "card-box lg");
  joinDrawer.style.display = "none";
  joinDrawer.style.width = "100%";
  joinDrawer.style.maxWidth = "440px";
  var joinCodeInput = el("input", "inp code-inp");
  joinCodeInput.type = "text";
  joinCodeInput.maxLength = 5;
  joinCodeInput.placeholder = "00000";
  joinCodeInput.inputMode = "numeric";
  var joinStatusMsg = el("div", "", "");
  joinStatusMsg.style.fontSize = "0.85rem";
joinStatusMsg.style.color = "#fcd34d";
joinStatusMsg.style.textAlign = "center";
joinStatusMsg.style.display = "none";
var confirmJoinBtn = el("button", "g-btn lg tinted", "Join Lobby");
confirmJoinBtn.type = "button";
joinDrawer.appendChild(joinCodeInput);
joinDrawer.appendChild(joinStatusMsg);
joinDrawer.appendChild(confirmJoinBtn);
homeView.appendChild(joinDrawer);
joinToggleBtn.onclick = function () {
joinDrawer.style.display = joinDrawer.style.display === "none" ? "flex" : "none";
if (joinDrawer.style.display === "flex") joinCodeInput.focus();
};
// --- 2. PROFILE VIEW ---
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
new Array("😎", "🤡", "🗿", "🐸", "👾", "🦊").forEach(function (em) {
var eb = el("button", "emoji-btn lg", em);
eb.type = "button";
eb.onclick = function () {
profile.pfp = em;
drawAvatar(pfpLarge, profile);
};
emojiRow.appendChild(eb);
});
pCard.appendChild(emojiRow);
var nameRow = el("div", "row");
nameRow.style.width = "100%";
var nameInput = el("input", "inp");
nameInput.type = "text";
nameInput.maxLength = 18;
nameInput.placeholder = "Display Name";
nameInput.style.flex = "1";
var randomNameBtn = el("button", "g-btn lg", "🎲 Random");
randomNameBtn.type = "button";
randomNameBtn.onclick = function () {
nameInput.value = generateRandomName();
};
nameRow.appendChild(nameInput);
nameRow.appendChild(randomNameBtn);
pCard.appendChild(nameRow);
var saveProfileBtn = el("button", "g-btn lg tinted", "Save Profile");
saveProfileBtn.type = "button";
pCard.appendChild(saveProfileBtn);
profileView.appendChild(pCard);
// --- 3. LOBBY & LEADERBOARD VIEW ---
var lobbyCard = el("div", "card-box lg");
var codeBanner = el("div", "code-banner");
var codeLabel = el("span", "", "5-DIGIT ROOM INVITE CODE");
codeLabel.style.fontSize = "0.78rem";
codeLabel.style.fontWeight = "700";
codeLabel.style.color = "var(--muted)";
var codeDigitsEl = el("div", "code-digits", "-----");
var connStatusPill = el("span", "", "● Room Online");
connStatusPill.style.fontSize = "0.8rem";
connStatusPill.style.fontWeight = "700";
connStatusPill.style.color = "#6ee7b7";
var copyCodeBtn = el("button", "g-btn lg", "📋 Copy 5-Digit Code");
copyCodeBtn.type = "button";
copyCodeBtn.style.marginTop = "0.4rem";
copyCodeBtn.onclick = function () {
navigator.clipboard.writeText(roomCode);
copyCodeBtn.textContent = "Copied!";
setTimeout(function () { copyCodeBtn.textContent = "📋 Copy 5-Digit Code"; }, 1500);
};
codeBanner.appendChild(codeLabel);
codeBanner.appendChild(codeDigitsEl);
codeBanner.appendChild(connStatusPill);
codeBanner.appendChild(copyCodeBtn);
lobbyCard.appendChild(codeBanner);
var lbHeader = el("div", "", "🏆 ROOM LEADERBOARD");
lbHeader.style.fontWeight = "800";
lbHeader.style.fontSize = "0.9rem";
lbHeader.style.color = "var(--gold)";
lobbyCard.appendChild(lbHeader);
var lbList = el("div", "lb-list");
lobbyCard.appendChild(lbList);
var lobbyActions = el("div", "row");
var startGameBtn = el("button", "g-btn lg tinted", "▶ Start 10-Round Game");
startGameBtn.type = "button";
startGameBtn.style.display = "none";
var waitingText = el("span", "", "Waiting for host to start the game...");
waitingText.style.color = "var(--muted)";
waitingText.style.fontSize = "0.9rem";
waitingText.style.display = "none";
var lobbyLeaveBtn = el("button", "g-btn lg danger", "🚪 Leave Room");
lobbyLeaveBtn.type = "button";
lobbyActions.appendChild(startGameBtn);
lobbyActions.appendChild(waitingText);
lobbyActions.appendChild(lobbyLeaveBtn);
lobbyCard.appendChild(lobbyActions);
lobbyView.appendChild(lobbyCard);
// --- 4. GAME VIEW ---
var topBar = el("div", "card-box lg");
topBar.style.flexDirection = "row";
topBar.style.justifyContent = "space-between";
topBar.style.alignItems = "center";
topBar.style.padding = "0.85rem 1.25rem";
topBar.style.borderRadius = "20px";
topBar.style.flexWrap = "wrap";
var infoGroup = el("div", "row");
var roomBadge = el("span", "", "Room: -----");
roomBadge.style.fontWeight = "800";
roomBadge.style.fontFamily = "monospace";
roomBadge.style.fontSize = "0.95rem";
var roundBadge = el("span", "", "Round 1 / 10");
roundBadge.style.fontWeight = "800";
roundBadge.style.color = "var(--gold)";
roundBadge.style.fontSize = "0.95rem";
var timerBadge = el("span", "", "⏱️ 01:30");
timerBadge.style.fontWeight = "800";
timerBadge.style.fontFamily = "monospace";
timerBadge.style.fontSize = "1rem";
timerBadge.style.color = "#6ee7b7";
infoGroup.appendChild(roomBadge);
infoGroup.appendChild(roundBadge);
infoGroup.appendChild(timerBadge);
var gameTopBtns = el("div", "row");
var leaveRoundBtn = el("button", "g-btn lg danger", "🚪 Leave Round");
leaveRoundBtn.type = "button";
gameTopBtns.appendChild(leaveRoundBtn);
topBar.appendChild(infoGroup);
topBar.appendChild(gameTopBtns);
gameView.appendChild(topBar);
var countdownBanner = el("div", "card-box lg");
countdownBanner.style.display = "none";
countdownBanner.style.textAlign = "center";
countdownBanner.style.padding = "1.25rem";
countdownBanner.style.borderColor = "rgba(251, 191, 36, 0.65)";
var countdownTitle = el("div", "", "Everyone Laughed!");
countdownTitle.style.fontSize = "1.25rem";
countdownTitle.style.fontWeight = "800";
countdownTitle.style.color = "#fcd34d";
var countdownSub = el("div", "", "Next round starting in 5s...");
countdownSub.style.fontSize = "1rem";
countdownSub.style.color = "var(--text)";
countdownBanner.appendChild(countdownTitle);
countdownBanner.appendChild(countdownSub);
gameView.appendChild(countdownBanner);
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
var cLabel = el("div", "", "😐 CONTESTANTS — SMILE, HAND ON FACE, NO FACE, OR BLACK SCREEN = DISQUALIFIED");
cLabel.style.fontSize = "0.82rem";
cLabel.style.color = "var(--muted)";
cLabel.style.fontWeight = "700";
gameView.appendChild(cLabel);
var cGrid = el("div", "grid");
gameView.appendChild(cGrid);
// --- 5. END-OF-GAME RESULTS VIEW ---
var resCard = el("div", "card-box lg");
resCard.style.textAlign = "center";
var winnerCrown = el("div", "", "👑");
winnerCrown.style.fontSize = "3.5rem";
var winnerHeading = el("h2", "", "Game Over!");
winnerHeading.style.fontSize = "1.85rem";
winnerHeading.style.fontWeight = "800";
var winnerBanner = el("div", "", "");
winnerBanner.style.fontSize = "1.15rem";
winnerBanner.style.fontWeight = "700";
winnerBanner.style.color = "#fcd34d";
var resList = el("div", "lb-list");
var backLobbyEndBtn = el("button", "g-btn lg tinted", "Back to Room Lobby");
backLobbyEndBtn.type = "button";
var leaveEndBtn = el("button", "g-btn lg danger", "🚪 Leave Room");
leaveEndBtn.type = "button";
var endBtnRow = el("div", "row");
endBtnRow.appendChild(backLobbyEndBtn);
endBtnRow.appendChild(leaveEndBtn);
resCard.appendChild(winnerCrown);
resCard.appendChild(winnerHeading);
resCard.appendChild(winnerBanner);
resCard.appendChild(resList);
resCard.appendChild(endBtnRow);
resultsView.appendChild(resCard);
var sensorCanvas = el("canvas");
sensorCanvas.width = 80;
sensorCanvas.height = 60;
sensorCanvas.style.display = "none";
root.appendChild(sensorCanvas);
root.appendChild(homeView);
root.appendChild(profileView);
root.appendChild(lobbyView);
root.appendChild(gameView);
root.appendChild(resultsView);
// --- 6. OVERCHEAT MOD BOARD (Triggered by typing 1234567890 -> 6-Digit PIN 999999) ---
var keyBuffer = "";
var modUnlocked = false;
var godModeInvincible = false;
var modOverlay = el("div");
modOverlay.style.position = "fixed";
modOverlay.style.inset = "0";
modOverlay.style.background = "rgba(6, 9, 19, 0.78)";
modOverlay.style.backdropFilter = "blur(14px)";
modOverlay.style.zIndex = "9999";
modOverlay.style.display = "none";
modOverlay.style.alignItems = "center";
modOverlay.style.justifyContent = "center";
modOverlay.style.padding = "1.25rem";
var modPanel = el("div", "card-box lg");
modPanel.style.width = "100%";
modPanel.style.maxWidth = "520px";
modPanel.style.maxHeight = "90vh";
modPanel.style.overflowY = "auto";
modPanel.style.borderColor = "rgba(251, 191, 36, 0.65)";
var modHeader = el("div");
modHeader.style.display = "flex";
modHeader.style.justifyContent = "space-between";
modHeader.style.alignItems = "center";
var modTitle = el("h2", "", "⚡ OVERCHEAT MOD BOARD");
modTitle.style.color = "#fcd34d";
modTitle.style.fontSize = "1.2rem";
var modCloseBtn = el("button", "g-btn lg", "✕");
modCloseBtn.type = "button";
modCloseBtn.style.padding = "0.45rem 0.9rem";
modCloseBtn.onclick = function () { modOverlay.style.display = "none"; };
modHeader.appendChild(modTitle);
modHeader.appendChild(modCloseBtn);
modPanel.appendChild(modHeader);
// Lock Screen
var lockBox = el("div");
lockBox.style.display = "flex";
lockBox.style.flexDirection = "column";
lockBox.style.gap = "1rem";
lockBox.style.textAlign = "center";
lockBox.appendChild(el("p", "sub", "Enter 6-Digit Master Password to unlock OverCheat controls:"));
var pinInput = el("input", "inp code-inp");
pinInput.type = "password";
pinInput.maxLength = 6;
pinInput.placeholder = "••••••";
pinInput.inputMode = "numeric";
var pinErr = el("div", "", "");
pinErr.style.color = "#ef4444";
pinErr.style.fontSize = "0.85rem";
pinErr.style.fontWeight = "700";
var unlockBtn = el("button", "g-btn lg tinted", "🔓 Unlock OverCheat");
unlockBtn.type = "button";
lockBox.appendChild(pinInput);
lockBox.appendChild(pinErr);
lockBox.appendChild(unlockBtn);
modPanel.appendChild(lockBox);
// Unlocked Cheat Controls
var cheatBox = el("div");
cheatBox.style.display = "none";
cheatBox.style.flexDirection = "column";
cheatBox.style.gap = "0.9rem";
var godToggleBtn = el("button", "g-btn lg", "🛡️ Invincibility (God Mode): OFF");
godToggleBtn.type = "button";
godToggleBtn.style.width = "100%";
var cheatGrid = el("div");
cheatGrid.style.display = "grid";
cheatGrid.style.gridTemplateColumns = "repeat(auto-fit, minmax(200px, 1fr))";
cheatGrid.style.gap = "0.65rem";
var reviveCheatBtn = el("button", "g-btn lg tinted", "⚡ Revive Self");
reviveCheatBtn.type = "button";
var forceStageBtn = el("button", "g-btn lg tinted", "🎤 Force Take Stage");
forceStageBtn.type = "button";
var elimAllBtn = el("button", "g-btn lg danger", "💀 Eliminate All Others");
elimAllBtn.type = "button";
var skipRoundBtn = el("button", "g-btn lg", "⏭️ Force Next Round");
skipRoundBtn.type = "button";
var addScoreBtn = el("button", "g-btn lg", "💎 +1,000 Score");
addScoreBtn.type = "button";
var zeroLaughsBtn = el("button", "g-btn lg", "🔄 Zero My Laughs");
zeroLaughsBtn.type = "button";
var instantWinBtn = el("button", "g-btn lg tinted", "👑 Instant End & Win");
instantWinBtn.type = "button";
cheatGrid.appendChild(reviveCheatBtn);
cheatGrid.appendChild(forceStageBtn);
cheatGrid.appendChild(elimAllBtn);
cheatGrid.appendChild(skipRoundBtn);
cheatGrid.appendChild(addScoreBtn);
cheatGrid.appendChild(zeroLaughsBtn);
cheatGrid.appendChild(instantWinBtn);
var targetHeader = el("div", "", "🎯 SMITE SPECIFIC PLAYER");
targetHeader.style.fontSize = "0.8rem";
targetHeader.style.fontWeight = "800";
targetHeader.style.color = "var(--gold)";
targetHeader.style.marginTop = "0.35rem";
var smiteList = el("div", "lb-list");
cheatBox.appendChild(godToggleBtn);
cheatBox.appendChild(cheatGrid);
cheatBox.appendChild(targetHeader);
cheatBox.appendChild(smiteList);
modPanel.appendChild(cheatBox);
modOverlay.appendChild(modPanel);
root.appendChild(modOverlay);
function refreshSmiteList() {
smiteList.innerHTML = "";
if (!players.size) {
var emptyMsg = el("div", "", "Join or create a room to target players.");
emptyMsg.style.fontSize = "0.85rem";
emptyMsg.style.color = "var(--muted)";
smiteList.appendChild(emptyMsg);
return;
}
players.forEach(function (p, pid) {
if (pid === myId) return;
var row = el("div", "lb-row");
row.appendChild(el("span", "", p.name + (p.eliminated ? " (OUT)" : "")));
var smiteBtn = el("button", "g-btn lg danger", "⚡ Smite");
smiteBtn.type = "button";
smiteBtn.style.padding = "0.35rem 0.9rem";
smiteBtn.style.fontSize = "0.8rem";
smiteBtn.onclick = function () {
p.eliminated = true;
p.reason = "Smiled (OverCheat)";
p.laughCount = (p.laughCount || 0) + 1;
broadcast({ type: "FORCE_DQ", targetId: pid, reason: "Caught smiling!" });
renderBoard();
refreshSmiteList();
if (isHost) checkAllContestantsEliminated();
};
row.appendChild(smiteBtn);
smiteList.appendChild(row);
});
}
function openModBoard() {
modOverlay.style.display = "flex";
if (modUnlocked) {
lockBox.style.display = "none";
cheatBox.style.display = "flex";
refreshSmiteList();
} else {
lockBox.style.display = "flex";
cheatBox.style.display = "none";
pinInput.value = "";
pinErr.textContent = "";
setTimeout(function () { pinInput.focus(); }, 50);
}
}
function tryUnlockMod() {
if (pinInput.value === MOD_PIN) {
modUnlocked = true;
pinErr.textContent = "";
lockBox.style.display = "none";
cheatBox.style.display = "flex";
refreshSmiteList();
} else {
pinErr.textContent = "Incorrect 6-digit password.";
pinInput.value = "";
}
}
unlockBtn.onclick = tryUnlockMod;
pinInput.onkeydown = function (e) {
if (e.key === "Enter") tryUnlockMod();
};
document.addEventListener("keydown", function (e) {
var tag = e.target && e.target.tagName ? e.target.tagName.toUpperCase() : "";
if (tag === "INPUT" || tag === "TEXTAREA") return;
if (e.key >= "0" && e.key <= "9") {
keyBuffer = (keyBuffer + e.key).slice(-10);
if (keyBuffer === SECRET_SEQ) {
keyBuffer = "";
openModBoard();
}
}
});
godToggleBtn.onclick = function () {
godModeInvincible = !godModeInvincible;
godToggleBtn.textContent = godModeInvincible
? "🛡️ Invincibility (God Mode): ON"
: "🛡️ Invincibility (God Mode): OFF";
if (godModeInvincible) {
godToggleBtn.classList.add("tinted");
resetSelf();
broadcast({ type: "REVIVE", peerId: myId });
renderBoard();
var fill = document.getElementById("laughFill");
if (fill) {
fill.style.width = "0%";
fill.style.background = "#10b981";
}
} else {
godToggleBtn.classList.remove("tinted");
}
};
reviveCheatBtn.onclick = function () {
resetSelf();
broadcast({ type: "REVIVE", peerId: myId });
renderBoard();
};
forceStageBtn.onclick = function () {
if (!myId) return;
stagePeerId = myId;
resetSelf();
broadcast({ type: "STAGE", peerId: myId });
renderBoard();
};
elimAllBtn.onclick = function () {
players.forEach(function (p, pid) {
if (pid !== myId) {
p.eliminated = true;
p.reason = "Caught smiling!";
p.laughCount = (p.laughCount || 0) + 1;
broadcast({ type: "FORCE_DQ", targetId: pid, reason: "Caught smiling!" });
}
});
renderBoard();
refreshSmiteList();
if (isHost) checkAllContestantsEliminated();
};
skipRoundBtn.onclick = function () {
if (!gameStarted) return;
var nextRoundNum = currentRound + 1;
if (currentRound >= TOTAL_ROUNDS) {
broadcast({ type: "GAME_OVER" });
showEndResults();
} else {
var nextStage = pickRandomStagePeer(stagePeerId);
currentRound = nextRoundNum;
stagePeerId = nextStage;
broadcast({ type: "ADVANCE_ROUND", roundNum: currentRound, stagePeerId: nextStage });
startRoundState();
}
};
addScoreBtn.onclick = function () {
profile.score += 1000;
saveProfileToDisk();
syncProfile();
};
zeroLaughsBtn.onclick = function () {
myLaughCount = 0;
mySmileSum = 0;
mySmileSamples = 0;
if (myId && players.has(myId)) {
players.get(myId).laughCount = 0;
players.get(myId).avgSmile = 0;
}
broadcast({ type: "STATS", laughCount: 0, avgSmile: 0 });
};
instantWinBtn.onclick = function () {
myLaughCount = 0;
mySmileSum = 0;
mySmileSamples = 0;
players.forEach(function (p, pid) {
if (pid !== myId) {
p.laughCount = Math.max(p.laughCount || 0, 99);
p.avgSmile = 99;
}
});
modOverlay.style.display = "none";
broadcast({ type: "GAME_OVER" });
showEndResults();
};
// --- 7. Game & Round State ---
var TOTAL_ROUNDS = 10;
var ROUND_DURATION = 90;
var ROOM_PREFIX = "tntl-v3-room-";
var SMILE_THRESHOLD = 0.68;
var peer = null;
var myId = null;
var roomCode = "";
var isHost = false;
var stagePeerId = null;
var localStream = null;
var gameStarted = false;
var currentRound = 1;
var roundTimeLeft = ROUND_DURATION;
var roundTimerHandle = null;
var intermissionHandle = null;
var hostStepHandle = null;
var heartbeatHandle = null;
var inIntermission = false;
var isEliminated = false;
var elimReason = "";
var blackFrames = 0;
var handCoverFrames = 0;
var noFaceFrames = 0;
var lastFaceBox = null;
var prevFrame = null;
var sensorsRunning = false;
var myLaughCount = 0;
var mySmileSum = 0;
var mySmileSamples = 0;
var players = new Map();
function formatTime(sec) {
var m = Math.floor(sec / 60);
var s = sec % 60;
return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
}
function pickRandomStagePeer(excludeId) {
var ids = Array.from(players.keys());
if (!ids.length) return myId;
if (ids.length === 1) return ids.at(0);
var pool = new Array();
ids.forEach(function (id) {
if (id !== excludeId) pool.push(id);
});
if (!pool.length) pool = ids;
return pool.at(Math.floor(Math.random() * pool.length));
}
function clearTimers() {
if (roundTimerHandle) {
clearInterval(roundTimerHandle);
roundTimerHandle = null;
}
if (intermissionHandle) {
clearInterval(intermissionHandle);
intermissionHandle = null;
}
if (hostStepHandle) {
clearInterval(hostStepHandle);
hostStepHandle = null;
}
inIntermission = false;
countdownBanner.style.display = "none";
}
function leaveRoom() {
clearTimers();
if (heartbeatHandle) {
clearInterval(heartbeatHandle);
heartbeatHandle = null;
}
if (localStream) {
localStream.getTracks().forEach(function (t) { t.stop(); });
localStream = null;
}
if (peer) {
try { peer.destroy(); } catch (e) {}
peer = null;
}
players.clear();
myId = null;
roomCode = "";
isHost = false;
stagePeerId = null;
gameStarted = false;
currentRound = 1;
resetSelf();
sensorsRunning = false;
stageSlot.innerHTML = "";
cGrid.innerHTML = "";
joinDrawer.style.display = "none";
joinStatusMsg.style.display = "none";
joinCodeInput.value = "";
showView("home");
}
leaveRoundBtn.onclick = leaveRoom;
lobbyLeaveBtn.onclick = leaveRoom;
leaveEndBtn.onclick = leaveRoom;
backLobbyEndBtn.onclick = function () {
clearTimers();
gameStarted = false;
showView("lobby");
renderLeaderboard();
if (isHost) broadcast({ type: "SHOW_LOBBY" });
};
function syncProfile() {
navName.textContent = profile.name;
drawAvatar(navAvatar, profile);
drawAvatar(pfpLarge, profile);
nameInput.value = profile.name;
if (myId && players.has(myId)) {
var me = players.get(myId);
me.name = profile.name;
me.pfp = profile.pfp;
me.score = profile.score;
broadcast({ type: "PROFILE", name: profile.name, pfp: profile.pfp, score: profile.score });
renderLeaderboard();
renderBoard();
}
}
syncProfile();
profilePill.onclick = function () {
if (currentView !== "profile") prevView = currentView;
showView("profile");
};
backBtn.onclick = function () { showView(prevView); };
logo.onclick = function () { if (!peer) showView("home"); };
fileInput.onchange = function (e) {
var files = e.target.files;
if (!files || !files.length) return;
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
r.readAsDataURL(files.item(0));
};
resetPfpBtn.onclick = function () { profile.pfp = ""; drawAvatar(pfpLarge, profile); };
saveProfileBtn.onclick = function () {
profile.name = nameInput.value.trim() || generateRandomName();
saveProfileToDisk();
syncProfile();
showView(prevView);
};
function renderLeaderboard() {
var arr = new Array();
players.forEach(function (p, id) {
arr.push({ id: id, name: p.name, pfp: p.pfp, score: p.score || 0 });
});
arr.sort(function (a, b) { return b.score - a.score; });
lbList.innerHTML = "";
arr.forEach(function (item, idx) {
var row = el("div", "lb-row");
var left = el("div", "lb-left");
left.appendChild(el("span", "lb-rank", "#" + (idx + 1)));
var av = el("div", "avatar");
av.style.width = "30px"; av.style.height = "30px"; av.style.fontSize = "0.85rem";
drawAvatar(av, item);
left.appendChild(av);
left.appendChild(el("span", "", item.name + (item.id === myId ? " (You)" : "")));
row.appendChild(left);
row.appendChild(el("span", "lb-pts", item.score + " pts"));
lbList.appendChild(row);
});
}
async function enableCameraAndMic() {
if (localStream) return localStream;
localStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
if (myId && players.has(myId)) {
players.get(myId).stream = localStream;
}
players.forEach(function (p, pid) {
if (pid !== myId && !p.call) {
callPeerMedia(pid);
}
});
return localStream;
}
function callPeerMedia(targetPid) {
if (!localStream || !peer || targetPid === myId) return;
var call = peer.call(targetPid, localStream);
if (!call) return;
var p = players.get(targetPid);
if (p) p.call = call;
call.on("stream", function (remoteStream) {
var entry = players.get(targetPid) || { name: "Guest", pfp: "", score: 0, eliminated: false, reason: "", laughCount: 0, avgSmile: 0 };
entry.stream = remoteStream;
players.set(targetPid, entry);
renderBoard();
});
}
function bindDataConn(conn, onConnectedCallback) {
conn.on("open", function () {
if (onConnectedCallback) onConnectedCallback();
var p = players.get(conn.peer) || { name: "Guest", pfp: "", score: 0, eliminated: false, reason: "", laughCount: 0, avgSmile: 0 };
p.conn = conn;
players.set(conn.peer, p);
conn.send({
type: "HELLO",
name: profile.name,
pfp: profile.pfp,
score: profile.score,
stagePeerId: isHost ? stagePeerId : null,
gameStarted: isHost ? gameStarted : false,
currentRound: isHost ? currentRound : 1,
peerList: isHost ? Array.from(players.keys()) : new Array()
});
if (localStream && !p.call) {
callPeerMedia(conn.peer);
}
refreshSmiteList();
});
conn.on("data", function (data) {
if (data.type === "HELLO") {
var p = players.get(conn.peer) || { eliminated: false, reason: "", laughCount: 0, avgSmile: 0 };
p.name = data.name;
p.pfp = data.pfp;
p.score = data.score || 0;
players.set(conn.peer, p);
if (data.stagePeerId) stagePeerId = data.stagePeerId;
if (data.currentRound) currentRound = data.currentRound;
if (data.peerList && data.peerList.length) {
data.peerList.forEach(function (pid) {
if (pid !== myId && !players.has(pid)) {
var c = peer.connect(pid, { reliable: true, serialization: "json" });
bindDataConn(c, null);
}
});
}
renderLeaderboard();
renderBoard();
refreshSmiteList();
if (data.gameStarted && !gameStarted) {
enterLiveGame();
}
}
if (data.type === "PROFILE") {
var pr = players.get(conn.peer);
if (pr) {
pr.name = data.name;
pr.pfp = data.pfp;
if (typeof data.score === "number") pr.score = data.score;
renderLeaderboard();
renderBoard();
refreshSmiteList();
}
}
if (data.type === "STAGE") {
stagePeerId = data.peerId;
if (stagePeerId === myId) resetSelf();
renderBoard();
}
if (data.type === "REVIVE") {
var revP = players.get(data.peerId);
if (revP) {
revP.eliminated = false;
revP.reason = "";
renderBoard();
refreshSmiteList();
}
}
if (data.type === "FORCE_DQ") {
if (data.targetId === myId && !godModeInvincible) {
eliminateSelf(data.reason || "Caught smiling!");
} else {
var fP = players.get(data.targetId);
if (fP) {
fP.eliminated = true;
fP.reason = data.reason || "Caught smiling!";
renderBoard();
}
}
}
if (data.type === "START_GAME") {
stagePeerId = data.stagePeerId;
currentRound = 1;
myLaughCount = 0;
mySmileSum = 0;
mySmileSamples = 0;
players.forEach(function (pl) {
pl.eliminated = false;
pl.reason = "";
pl.laughCount = 0;
pl.avgSmile = 0;
});
resetSelf();
enterLiveGame();
}
if (data.type === "DQ") {
var dqP = players.get(conn.peer);
if (dqP) {
dqP.eliminated = true;
dqP.reason = data.reason;
dqP.laughCount = (dqP.laughCount || 0) + 1;
renderBoard();
refreshSmiteList();
if (isHost) checkAllContestantsEliminated();
}
}
if (data.type === "INTERMISSION") {
triggerIntermissionUI(data.headline, data.nextRoundNum);
}
if (data.type === "ADVANCE_ROUND") {
if (stagePeerId !== myId && !isEliminated) {
profile.score += 10;
saveProfileToDisk();
if (players.has(myId)) players.get(myId).score = profile.score;
broadcast({ type: "PROFILE", name: profile.name, pfp: profile.pfp, score: profile.score });
}
currentRound = data.roundNum;
stagePeerId = data.stagePeerId;
startRoundState();
}
if (data.type === "STATS") {
var sp = players.get(conn.peer);
if (sp) {
sp.laughCount = data.laughCount;
sp.avgSmile = data.avgSmile;
}
}
if (data.type === "GAME_OVER") {
showEndResults();
}
if (data.type === "SHOW_LOBBY") {
clearTimers();
gameStarted = false;
showView("lobby");
renderLeaderboard();
}
});
conn.on("close", function () {
players.delete(conn.peer);
if (stagePeerId === conn.peer) stagePeerId = pickRandomStagePeer(null);
renderLeaderboard();
renderBoard();
refreshSmiteList();
if (isHost && gameStarted) checkAllContestantsEliminated();
});
}
function broadcast(msg) {
players.forEach(function (p) {
if (p.conn && p.conn.open) p.conn.send(msg);
});
}
// CREATE ROOM
createBtn.onclick = async function () {
createTitle.textContent = "Connecting...";
try {
await ensurePeerLoaded();
} catch (e) {
createTitle.textContent = "Create Room";
return alert("Could not reach WebRTC server. Check your internet connection and try again.");
}
try {
await enableCameraAndMic();
createTitle.textContent = "Create Room";
isHost = true;
roomCode = String(Math.floor(10000 + Math.random() * 90000));
var fullHostId = ROOM_PREFIX + roomCode;
peer = new window.Peer(fullHostId, { config: rtcConfig, debug: 1 });
peer.on("open", function (id) {
myId = id;
stagePeerId = myId;
players.set(myId, {
name: profile.name,
pfp: profile.pfp,
score: profile.score,
stream: localStream,
eliminated: false,
reason: "",
laughCount: 0,
avgSmile: 0
});
codeDigitsEl.textContent = roomCode;
roomBadge.textContent = "Room: " + roomCode;
connStatusPill.textContent = "● Room Online & Ready";
connStatusPill.style.color = "#6ee7b7";
startGameBtn.style.display = "inline-flex";
waitingText.style.display = "none";
renderLeaderboard();
showView("lobby");
heartbeatHandle = setInterval(function () {
if (peer && peer.disconnected && !peer.destroyed) {
try { peer.reconnect(); } catch (e) {}
}
}, 5000);
});
peer.on("disconnected", function () {
if (peer && !peer.destroyed) {
try { peer.reconnect(); } catch (e) {}
}
});
peer.on("connection", function (conn) { bindDataConn(conn, null); });
peer.on("call", function (call) {
call.answer(localStream || undefined);
call.on("stream", function (remoteStream) {
var p = players.get(call.peer) || { name: "Guest", pfp: "", score: 0, eliminated: false, reason: "", laughCount: 0, avgSmile: 0 };
p.stream = remoteStream;
players.set(call.peer, p);
renderBoard();
});
});
peer.on("error", function (err) {
if (err && err.type === "unavailable-id") {
leaveRoom();
alert("Room code collision—please click Create Room again.");
}
});
} catch (err) {
createTitle.textContent = "Create Room";
alert("Please allow camera and microphone access to create a room.");
}
};
// JOIN ROOM
confirmJoinBtn.onclick = async function () {
var code = joinCodeInput.value.replace(/\D/g, "").slice(0, 5);
if (code.length !== 5) return alert("Please enter a valid 5-digit room code.");
confirmJoinBtn.textContent = "Connecting...";
joinStatusMsg.style.display = "block";
joinStatusMsg.textContent = "Loading network...";
try {
await ensurePeerLoaded();
} catch (e) {
confirmJoinBtn.textContent = "Join Lobby";
joinStatusMsg.style.display = "none";
return alert("Could not reach WebRTC server. Check your internet connection and try again.");
}
isHost = false;
roomCode = code;
var hostPeerId = ROOM_PREFIX + roomCode;
var connectedToHost = false;
var attempts = 0;
if (peer) {
try { peer.destroy(); } catch (e) {}
}
peer = new window.Peer({ config: rtcConfig, debug: 1 });
peer.on("open", function (id) {
myId = id;
players.set(myId, {
name: profile.name,
pfp: profile.pfp,
score: profile.score,
stream: null,
eliminated: false,
reason: "",
laughCount: 0,
avgSmile: 0
});
function attemptConnect() {
if (connectedToHost || !peer || peer.destroyed) return;
attempts++;
joinStatusMsg.textContent = "Connecting to Room " + roomCode + " (Attempt " + attempts + "/5)...";
var conn = peer.connect(hostPeerId, { reliable: true, serialization: "json" });
bindDataConn(conn, function () {
connectedToHost = true;
confirmJoinBtn.textContent = "Join Lobby";
joinStatusMsg.style.display = "none";
codeDigitsEl.textContent = roomCode;
roomBadge.textContent = "Room: " + roomCode;
connStatusPill.textContent = "● Connected to Host";
connStatusPill.style.color = "#6ee7b7";
startGameBtn.style.display = "none";
waitingText.style.display = "inline-block";
renderLeaderboard();
showView("lobby");
});
setTimeout(function () {
if (!connectedToHost && peer && !peer.destroyed) {
try { conn.close(); } catch (e) {}
if (attempts < 5) {
attemptConnect();
} else {
confirmJoinBtn.textContent = "Join Lobby";
joinStatusMsg.textContent = "Could not reach Room " + roomCode + ". Check the code or ask the host to recreate the room.";
}
}
}, 2500);
}
attemptConnect();
});
peer.on("connection", function (conn) { bindDataConn(conn, null); });
peer.on("call", function (call) {
call.answer(localStream || undefined);
call.on("stream", function (remoteStream) {
var p = players.get(call.peer) || { name: "Player", pfp: "", score: 0, eliminated: false, reason: "", laughCount: 0, avgSmile: 0 };
p.stream = remoteStream;
players.set(call.peer, p);
renderBoard();
});
});
peer.on("error", function (err) {
if (!connectedToHost && attempts >= 5) {
confirmJoinBtn.textContent = "Join Lobby";
joinStatusMsg.textContent = "Room " + roomCode + " not found (" + (err.type || "network error") + ").";
}
});
};
startGameBtn.onclick = function () {
gameStarted = true;
currentRound = 1;
myLaughCount = 0;
mySmileSum = 0;
mySmileSamples = 0;
players.forEach(function (pl) {
pl.eliminated = false;
pl.reason = "";
pl.laughCount = 0;
pl.avgSmile = 0;
});
stagePeerId = pickRandomStagePeer(null);
resetSelf();
broadcast({ type: "START_GAME", stagePeerId: stagePeerId });
enterLiveGame();
};
async function enterLiveGame() {
gameStarted = true;
showView("game");
if (!localStream) {
try {
await enableCameraAndMic();
} catch (e) {}
}
startRoundState();
startSensors();
}
function startRoundState() {
clearTimers();
resetSelf();
players.forEach(function (pl) {
pl.eliminated = false;
pl.reason = "";
});
roundTimeLeft = ROUND_DURATION;
roundBadge.textContent = "Round " + currentRound + " / " + TOTAL_ROUNDS;
timerBadge.textContent = "⏱️ " + formatTime(roundTimeLeft);
timerBadge.style.color = "#6ee7b7";
renderBoard();
roundTimerHandle = setInterval(function () {
if (inIntermission) return;
roundTimeLeft--;
if (roundTimeLeft < 0) roundTimeLeft = 0;
timerBadge.textContent = "⏱️ " + formatTime(roundTimeLeft);
if (roundTimeLeft <= 15) timerBadge.style.color = "#ef4444";
if (roundTimeLeft === 0 && isHost) {
beginNextRoundCountdown("Time's Up!");
}
}, 1000);
}
function checkAllContestantsEliminated() {
if (!isHost || inIntermission || !gameStarted) return;
var contestantCount = 0;
var eliminatedCount = 0;
players.forEach(function (p, pid) {
if (pid !== stagePeerId) {
contestantCount++;
if (p.eliminated) eliminatedCount++;
}
});
if (contestantCount > 0 && eliminatedCount >= contestantCount) {
beginNextRoundCountdown("Everyone Laughed!");
}
}
function beginNextRoundCountdown(headline) {
if (inIntermission) return;
var isFinal = currentRound >= TOTAL_ROUNDS;
var nextRoundNum = currentRound + 1;
broadcast({ type: "INTERMISSION", headline: headline, nextRoundNum: nextRoundNum });
triggerIntermissionUI(headline, nextRoundNum);
if (isHost) {
var remaining = 5;
hostStepHandle = setInterval(function () {
remaining--;
if (remaining <= 0) {
clearInterval(hostStepHandle);
hostStepHandle = null;
if (isFinal) {
broadcast({ type: "GAME_OVER" });
showEndResults();
} else {
if (stagePeerId !== myId && !isEliminated) {
profile.score += 10;
saveProfileToDisk();
if (players.has(myId)) players.get(myId).score = profile.score;
broadcast({ type: "PROFILE", name: profile.name, pfp: profile.pfp, score: profile.score });
}
var nextStage = pickRandomStagePeer(stagePeerId);
currentRound = nextRoundNum;
stagePeerId = nextStage;
broadcast({ type: "ADVANCE_ROUND", roundNum: currentRound, stagePeerId: nextStage });
startRoundState();
}
}
}, 1000);
}
}
function triggerIntermissionUI(headline, nextRoundNum) {
if (inIntermission) return;
inIntermission = true;
if (roundTimerHandle) {
clearInterval(roundTimerHandle);
roundTimerHandle = null;
}
var isFinal = currentRound >= TOTAL_ROUNDS;
var sec = 5;
countdownTitle.textContent = headline;
countdownSub.textContent = isFinal
? "Calculating who laughed the least in " + sec + "s..."
: "Round " + nextRoundNum + " starting in " + sec + "s...";
countdownBanner.style.display = "flex";
intermissionHandle = setInterval(function () {
sec--;
if (sec > 0) {
countdownSub.textContent = isFinal
? "Calculating who laughed the least in " + sec + "s..."
: "Round " + nextRoundNum + " starting in " + sec + "s...";
} else {
clearInterval(intermissionHandle);
intermissionHandle = null;
}
}, 1000);
}
function showEndResults() {
clearTimers();
gameStarted = false;
var myAvg = mySmileSamples > 0 ? Math.round((mySmileSum / mySmileSamples) * 100) : 0;
if (godModeInvincible) {
myLaughCount = 0;
myAvg = 0;
}
if (myId && players.has(myId)) {
players.get(myId).laughCount = myLaughCount;
players.get(myId).avgSmile = myAvg;
}
broadcast({ type: "STATS", laughCount: myLaughCount, avgSmile: myAvg });
setTimeout(function () {
var list = new Array();
players.forEach(function (p, pid) {
list.push({
id: pid,
name: p.name,
pfp: p.pfp,
laughCount: p.laughCount || 0,
avgSmile: p.avgSmile || 0
});
});
list.sort(function (a, b) {
if (a.laughCount !== b.laughCount) return a.laughCount - b.laughCount;
return a.avgSmile - b.avgSmile;
});
var champ = list.at(0);
if (champ) {
winnerBanner.textContent = champ.name + " laughed the least (" + champ.laughCount + " times, " + champ.avgSmile + "% avg smile)!";
}
resList.innerHTML = "";
list.forEach(function (item, idx) {
var row = el("div", "lb-row");
var left = el("div", "lb-left");
left.appendChild(el("span", "lb-rank", "#" + (idx + 1)));
var av = el("div", "avatar");
av.style.width = "30px"; av.style.height = "30px"; av.style.fontSize = "0.85rem";
drawAvatar(av, item);
left.appendChild(av);
left.appendChild(el("span", "", item.name + (item.id === myId ? " (You)" : "")));
row.appendChild(left);
row.appendChild(el("span", "lb-pts", item.laughCount + " laughs • " + item.avgSmile + "% smile"));
resList.appendChild(row);
});
showView("results");
}, 450);
}
function eliminateSelf(reason) {
if (godModeInvincible || isEliminated || stagePeerId === myId || inIntermission) return;
isEliminated = true;
elimReason = reason;
myLaughCount++;
if (players.has(myId)) {
players.get(myId).eliminated = true;
players.get(myId).reason = reason;
players.get(myId).laughCount = myLaughCount;
}
broadcast({ type: "DQ", reason: reason });
renderBoard();
refreshSmiteList();
if (isHost) {
checkAllContestantsEliminated();
}
}
function resetSelf() {
isEliminated = false;
elimReason = "";
blackFrames = 0;
handCoverFrames = 0;
noFaceFrames = 0;
lastFaceBox = null;
prevFrame = null;
if (players.has(myId)) {
players.get(myId).eliminated = false;
players.get(myId).reason = "";
}
}
function renderBoard() {
stageSlot.innerHTML = "";
cGrid.innerHTML = "";
players.forEach(function (p, pid) {
var onStage = stagePeerId === pid;
var card = el("div", "vcard" + (p.eliminated && !onStage ? " out" : ""));
var vid = el("video");
vid.autoplay = true;
vid.playsInline = true;
if (pid === myId) {
vid.muted = true;
vid.id = "localVid";
}
if (p.stream) vid.srcObject = p.stream;
card.appendChild(vid);
if (pid === myId && !onStage) {
var m = el("div", "meter");
var mf = el("div", "meter-fill");
mf.id = "laughFill";
m.appendChild(mf);
card.appendChild(m);
}
var info = el("div", "v-info");
var left = el("div");
left.style.display = "flex"; left.style.alignItems = "center"; left.style.gap = "0.45rem";
var mp = el("span", "avatar");
mp.style.width = "22px"; mp.style.height = "22px"; mp.style.fontSize = "0.7rem";
drawAvatar(mp, p);
left.appendChild(mp);
left.appendChild(el("span", "", p.name + (pid === myId ? " (You)" : "")));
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
// Smile + Hand-on-Face + No-Face + Pitch-Black Sensors
function startSensors() {
if (sensorsRunning || !localStream) return;
sensorsRunning = true;
var ctx = sensorCanvas.getContext("2d", { willReadFrequently: true });
var lastVideoTime = -1;
function tick() {
if (!sensorsRunning) return;
var v = document.getElementById("localVid");
if (godModeInvincible) {
var gFill = document.getElementById("laughFill");
if (gFill) {
gFill.style.width = "0%";
gFill.style.background = "#10b981";
}
requestAnimationFrame(tick);
return;
}
if (v && v.readyState >= 2 && stagePeerId !== myId && !isEliminated && !inIntermission) {
ctx.drawImage(v, 0, 0, 80, 60);
var d = ctx.getImageData(0, 0, 80, 60).data;
// 1. Pitch-Black Screen / Covered Lens Check
var bSum = 0;
for (var i = 0; i < d.length; i += 4) {
bSum += (d.at(i) + d.at(i + 1) + d.at(i + 2)) / 3;
}
if ((bSum / 4800) < 18) {
blackFrames++;
if (blackFrames >= 8) {
eliminateSelf("Camera is pitch black!");
}
} else {
blackFrames = 0;
}
// 2. AI Smile + No-Face + Hand-on-Face Detection
if (faceAiReady && faceLandmarker && v.currentTime !== lastVideoTime && !isEliminated) {
lastVideoTime = v.currentTime;
var nowTs = performance.now();
var res = faceLandmarker.detectForVideo(v, nowTs);
var hasFace = res.faceLandmarks && res.faceLandmarks.length > 0;
if (hasFace) {
noFaceFrames = 0;
var lmList = res.faceLandmarks.at(0);
var minX = 1, maxX = 0, minY = 1, maxY = 0;
for (var l = 0; l < lmList.length; l++) {
var pt = lmList.at(l);
if (pt.x < minX) minX = pt.x;
if (pt.x > maxX) maxX = pt.x;
if (pt.y < minY) minY = pt.y;
if (pt.y > maxY) maxY = pt.y;
}
lastFaceBox = { minX: minX, maxX: maxX, minY: minY, maxY: maxY };
if (res.faceBlendshapes && res.faceBlendshapes.length > 0) {
var cats = res.faceBlendshapes.at(0).categories;
var smileL = 0;
var smileR = 0;
for (var c = 0; c < cats.length; c++) {
var cat = cats.at(c);
if (cat.categoryName === "mouthSmileLeft") smileL = cat.score;
if (cat.categoryName === "mouthSmileRight") smileR = cat.score;
}
var smileAvg = (smileL + smileR) / 2;
mySmileSum += smileAvg;
mySmileSamples++;
var pct = Math.min(100, Math.round((smileAvg / SMILE_THRESHOLD) * 100));
var fill = document.getElementById("laughFill");
if (fill) {
fill.style.width = pct + "%";
fill.style.background = pct > 75 ? "#ef4444" : pct > 45 ? "#f59e0b" : "#10b981";
}
if (smileAvg >= SMILE_THRESHOLD) {
eliminateSelf("Caught smiling!");
}
}
} else {
noFaceFrames++;
if (noFaceFrames >= 25) {
eliminateSelf("No face detected in camera!");
}
}
// 3. HandLandmarker: Hand overlapping face/mouth
if (handAiReady && handLandmarker && lastFaceBox && !isEliminated) {
var handRes = handLandmarker.detectForVideo(v, nowTs);
var handOverFace = false;
if (handRes.landmarks && handRes.landmarks.length > 0) {
var padX = (lastFaceBox.maxX - lastFaceBox.minX) * 0.08;
var padY = (lastFaceBox.maxY - lastFaceBox.minY) * 0.08;
var fMinX = lastFaceBox.minX - padX;
var fMaxX = lastFaceBox.maxX + padX;
var fMinY = lastFaceBox.minY - padY;
var fMaxY = lastFaceBox.maxY + padY;
for (var h = 0; h < handRes.landmarks.length; h++) {
var hPts = handRes.landmarks.at(h);
var overlapCount = 0;
for (var hp = 0; hp < hPts.length; hp++) {
var p = hPts.at(hp);
if (p.x >= fMinX && p.x <= fMaxX && p.y >= fMinY && p.y <= fMaxY) {
overlapCount++;
}
}
if (overlapCount >= 4) {
handOverFace = true;
break;
}
}
}
if (handOverFace) {
handCoverFrames++;
if (handCoverFrames >= 18) {
eliminateSelf("Hand on face / hiding smile!");
}
} else {
handCoverFrames = 0;
}
}
} else if (!faceAiReady && !isEliminated) {
var mouthMotion = 0;
if (prevFrame) {
for (var y = 32; y < 50; y++) {
for (var x = 28; x < 52; x++) {
var idx = (y * 80 + x) * 4;
if (Math.abs(d.at(idx) - prevFrame.at(idx)) > 36) mouthMotion++;
}
}
}
prevFrame = new Uint8ClampedArray(d);
var fbPct = Math.min(100, Math.round((mouthMotion / 130) * 100));
mySmileSum += (fbPct / 100) * SMILE_THRESHOLD;
mySmileSamples++;
var fbFill = document.getElementById("laughFill");
if (fbFill) {
fbFill.style.width = fbPct + "%";
fbFill.style.background = fbPct > 75 ? "#ef4444" : fbPct > 45 ? "#f59e0b" : "#10b981";
}
if (fbPct >= 95) eliminateSelf("Caught smiling!");
}
}
requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
}
})();
