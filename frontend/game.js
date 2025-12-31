const startBtn = document.getElementById("startBtn");
const cashoutBtn = document.getElementById("cashoutBtn");
const autoPlayBtn = document.getElementById("autoPlayBtn");
const balanceEl = document.getElementById("balance");
const gridEl = document.getElementById("grid");
const betInput = document.getElementById("betAmount");
const mineCountSelect = document.getElementById("mineCount");
const winStreakEl = document.getElementById("winStreak");
const multiplierEl = document.getElementById("multiplier");
const leaderboardEl = document.getElementById("leaderboard");

const goldSound = document.getElementById("goldSound");
const mineSound = document.getElementById("mineSound");

let gameId = null;
let gameOver = false;
let winStreak = 0;
let multiplier = 1;

// Confetti
function launchConfetti() {
  const confettiContainer = document.getElementById("confetti");
  for (let i=0;i<50;i++){
    const piece=document.createElement("div");
    piece.classList.add("confetti-piece");
    piece.style.left=Math.random()*window.innerWidth+"px";
    piece.style.backgroundColor=`hsl(${Math.random()*360},100%,50%)`;
    confettiContainer.appendChild(piece);
    setTimeout(()=>piece.remove(),3000);
  }
}

// Sparkle
function launchSparkle(tile){
  const sparkle=document.createElement("div");
  sparkle.classList.add("sparkle");
  const rect=tile.getBoundingClientRect();
  sparkle.style.left=rect.left+rect.width/2+"px";
  sparkle.style.top=rect.top+"px";
  document.body.appendChild(sparkle);
  setTimeout(()=>sparkle.remove(),500);
}

// Leaderboard
function updateLeaderboard(playerName="You", score=0){
  const li=document.createElement("li");
  li.textContent=`${playerName}: ${score}`;
  leaderboardEl.prepend(li);
}

// Smooth balance update
function updateBalance(newBalance){
  const current=parseInt(balanceEl.textContent);
  const diff=newBalance-current;
  if(diff===0) return;
  let start=current;
  const step=diff/20;
  const interval=setInterval(()=>{
    start+=step;
    balanceEl.textContent=Math.round(start);
    if((step>0 && start>=newBalance)||(step<0 && start<=newBalance)){
      balanceEl.textContent=newBalance;
      clearInterval(interval);
    }
  },20);
}

// Create Grid
function createGrid(){
  gridEl.innerHTML="";
  for(let i=0;i<25;i++){
    const tile=document.createElement("div");
    tile.classList.add("tile","start-animation");
    tile.textContent="?";
    tile.addEventListener("click",()=>clickTile(tile,i));
    gridEl.appendChild(tile);
  }
  winStreak=0;
  multiplier=1;
  winStreakEl.textContent=winStreak;
  multiplierEl.textContent=multiplier.toFixed(2);
}

// Click Tile
async function clickTile(tile,index){
  if(!gameId||tile.classList.contains("clicked")||gameOver) return;
  const bet=parseInt(betInput.value)||100;
  const res=await fetch("http://localhost:3000/click-tile",{
    method:"POST",
    headers:{"Content-Type":"application/json"},
    body:JSON.stringify({gameId,index,bet})
  });
  const data=await res.json();
  if(data.error){alert(data.error); return;}

  tile.textContent=data.result==="mine"?"💣":"💰";
  tile.classList.add("clicked",data.result==="mine"?"mine":"gold");

  if(data.result==="mine"){
    gameOver=true;
    winStreak=0;
    multiplier=1;
    winStreakEl.textContent=winStreak;
    multiplierEl.textContent=multiplier.toFixed(2);
    if(mineSound) mineSound.play();
    launchConfetti();
    alert("You clicked a mine! Game Over!");
    updateLeaderboard("You",parseInt(balanceEl.textContent));
  } else {
    winStreak++;
    multiplier=1+winStreak*0.15;
    winStreakEl.textContent=winStreak;
    multiplierEl.textContent=multiplier.toFixed(2);
    if(goldSound) goldSound.play();
    launchConfetti();
    launchSparkle(tile);
    const bonus=Math.floor(bet*(multiplier-1));
    updateBalance(data.balance+bonus);
  }
}

// Start Game
startBtn.addEventListener("click", async ()=>{
  gameOver=false;
  const mineCount=parseInt(mineCountSelect.value);
  const res=await fetch("http://localhost:3000/start-game",{
    method:"POST",
    headers:{"Content-Type":"application/json"},
    body:JSON.stringify({mineCount})
  });
  const data=await res.json();
  gameId=data.gameId;
  updateBalance(data.balance);
  createGrid();
});

// Cashout
cashoutBtn.addEventListener("click", async ()=>{
  if(!gameId) return;
  const res=await fetch("http://localhost:3000/cashout",{
    method:"POST",
    headers:{"Content-Type":"application/json"},
    body:JSON.stringify({gameId})
  });
  const data=await res.json();
  alert("Cashout balance: "+data.balance);
  gridEl.innerHTML="";
  balanceEl.textContent="0";
  gameId=null;
  gameOver=false;
});

// Auto Play
autoPlayBtn.addEventListener("click", async ()=>{
  if(!gameId||gameOver) return;
  for(let i=0;i<25;i++){
    const tile=gridEl.children[i];
    if(!tile.classList.contains("clicked")){
      await clickTile(tile,i);
      if(gameOver) break;
      await new Promise(r=>setTimeout(r,300));
    }
  }
});

// Touch support
gridEl.addEventListener("touchstart", e=>{
  const tile=e.target.closest(".tile");
  if(tile) tile.click();
});
