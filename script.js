const initialAuctions = [
  {id:1,title:"Retro instant camera",category:"Electronics",emoji:"📷",bg:"#e7e4d9",price:2450,bids:12,ends:42},
  {id:2,title:"Handcrafted ceramic vase",category:"Art",emoji:"🏺",bg:"#e9ddd2",price:1800,bids:8,ends:95},
  {id:3,title:"Classic wristwatch",category:"Fashion",emoji:"⌚",bg:"#dce8df",price:8500,bids:21,ends:18},
  {id:4,title:"Vintage vinyl collection",category:"Collectibles",emoji:"💿",bg:"#e3e0ef",price:1200,bids:6,ends:130},
  {id:5,title:"Limited edition sneakers",category:"Fashion",emoji:"👟",bg:"#f0e2d8",price:4200,bids:17,ends:65},
  {id:6,title:"Wireless headphones",category:"Electronics",emoji:"🎧",bg:"#dce7ed",price:3100,bids:14,ends:80},
  {id:7,title:"Abstract canvas artwork",category:"Art",emoji:"🎨",bg:"#f0e4bc",price:5600,bids:9,ends:155},
  {id:8,title:"Rare comic book",category:"Collectibles",emoji:"📚",bg:"#e7dfe0",price:950,bids:11,ends:33}
];
let auctions = JSON.parse(localStorage.getItem("bidbayAuctions") || "null") || initialAuctions;
let watched = JSON.parse(localStorage.getItem("bidbayWatched") || "[]");
let currentUser = JSON.parse(localStorage.getItem("bidbayUser") || "null");
let authMode = "login";
let activeBidId = null;

const $ = id => document.getElementById(id);
const grid = $("auctionGrid");
const authDialog = $("authDialog");
const bidDialog = $("bidDialog");
const sellDialog = $("sellDialog");

function saveAuctions(){ localStorage.setItem("bidbayAuctions", JSON.stringify(auctions)); }
function money(value){ return "₹" + Number(value).toLocaleString("en-IN"); }
function toast(message){
  const el=$("toast"); el.textContent=message; el.classList.add("show");
  clearTimeout(toast.timer); toast.timer=setTimeout(()=>el.classList.remove("show"),2600);
}
function remaining(minutes){
  if(minutes<60) return `${minutes}m left`;
  const hours=Math.floor(minutes/60), mins=minutes%60;
  return `${hours}h ${mins}m left`;
}
function render(){
  const search=$("searchInput").value.trim().toLowerCase();
  const category=$("categoryFilter").value;
  const sort=$("sortSelect").value;
  let list=auctions.filter(a=>(category==="all"||a.category===category)&&
    (a.title.toLowerCase().includes(search)||a.category.toLowerCase().includes(search)));
  if(sort==="ending") list.sort((a,b)=>a.ends-b.ends);
  if(sort==="price-low") list.sort((a,b)=>a.price-b.price);
  if(sort==="price-high") list.sort((a,b)=>b.price-a.price);
  if(sort==="popular") list.sort((a,b)=>b.bids-a.bids);
  grid.innerHTML=list.map(a=>`
    <article class="auction-card">
      <div class="item-visual" style="--item-bg:${a.bg||"#e9eee4"}">
        <span class="item-category">${a.category}</span>
        <button class="watch-btn ${watched.includes(a.id)?"watched":""}" data-watch="${a.id}" aria-label="Watch item">${watched.includes(a.id)?"♥":"♡"}</button>
        <span class="item-emoji">${a.emoji}</span>
      </div>
      <div class="card-body">
        <h3 class="card-title">${escapeHtml(a.title)}</h3>
        <div class="card-meta"><span>◷ ${remaining(a.ends)}</span><span>${a.bids} bids</span></div>
        <div class="price-row"><div><span class="price-label">CURRENT BID</span><span class="price">${money(a.price)}</span></div><span class="bid-count">#${String(a.id).padStart(3,"0")}</span></div>
        <button class="btn btn-primary bid-card-btn" data-bid="${a.id}">Place a bid <span>↗</span></button>
      </div>
    </article>`).join("");
  $("emptyState").classList.toggle("hidden",list.length>0);
}
function escapeHtml(value){
  return String(value).replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function openAuth(mode){
  authMode=mode;
  $("authTitle").textContent=mode==="login"?"Log in":"Create your account";
  $("authSubmit").textContent=mode==="login"?"Log in":"Sign up";
  $("authName").required=mode==="register";
  $("authName").style.display=mode==="login"?"none":"";
  authDialog.showModal();
}
function openBid(id){
  if(!currentUser){toast("Please log in before placing a bid.");openAuth("login");return;}
  const item=auctions.find(a=>a.id===id); if(!item)return;
  activeBidId=id;
  $("bidTitle").textContent=item.title;
  $("bidCurrent").textContent=money(item.price);
  $("bidAmount").min=item.price+1;
  $("bidAmount").value=item.price+100;
  bidDialog.showModal();
}
$("loginBtn").addEventListener("click",()=>openAuth("login"));
$("registerBtn").addEventListener("click",()=>openAuth("register"));
$("sellBtn").addEventListener("click",()=>{if(!currentUser){toast("Log in to create a listing.");openAuth("login");return;}sellDialog.showModal();});
$("authForm").addEventListener("submit",e=>{
  e.preventDefault();
  const email=$("authEmail").value.trim();
  const name=authMode==="register"?$("authName").value.trim():(email.split("@")[0]||"Bidder");
  if(!email||!$("authPassword").value){toast("Please fill in all required fields.");return;}
  currentUser={name,email};localStorage.setItem("bidbayUser",JSON.stringify(currentUser));
  authDialog.close();toast(`Welcome, ${name}!`);
  $("loginBtn").textContent=name.split(" ")[0];$("registerBtn").textContent="Account";
});
$("bidForm").addEventListener("submit",e=>{
  e.preventDefault();const amount=Number($("bidAmount").value);
  const item=auctions.find(a=>a.id===activeBidId);
  if(!item||!Number.isFinite(amount)||amount<=item.price){toast("Enter a bid higher than the current price.");return;}
  item.price=amount;item.bids++;item.ends=Math.max(5,item.ends-1);saveAuctions();render();bidDialog.close();
  toast(`Bid placed successfully at ${money(amount)}!`);
});
$("sellForm").addEventListener("submit",e=>{
  e.preventDefault();const title=$("sellTitle").value.trim(),price=Number($("sellPrice").value);
  if(!title||!Number.isFinite(price)||price<=0){toast("Enter a valid title and starting bid.");return;}
  auctions.unshift({id:Date.now(),title,category:$("sellCategory").value,emoji:$("sellEmoji").value.trim()||"📦",bg:"#e3e9dc",price,bids:0,ends:240});
  saveAuctions();render();sellDialog.close();e.target.reset();toast("Your item has been listed!");
});
grid.addEventListener("click",e=>{
  const watch=e.target.closest("[data-watch]");
  if(watch){const id=Number(watch.dataset.watch);watched=watched.includes(id)?watched.filter(x=>x!==id):[...watched,id];localStorage.setItem("bidbayWatched",JSON.stringify(watched));render();return;}
  const bid=e.target.closest("[data-bid]");if(bid)openBid(Number(bid.dataset.bid));
});
$("searchInput").addEventListener("input",render);
$("categoryFilter").addEventListener("change",()=>{
  document.querySelectorAll(".chip").forEach(c=>c.classList.toggle("active",c.dataset.category===$("categoryFilter").value));
  render();
});
$("sortSelect").addEventListener("change",render);
$("categoryChips").addEventListener("click",e=>{
  const chip=e.target.closest(".chip");if(!chip)return;
  $("categoryFilter").value=chip.dataset.category;
  document.querySelectorAll(".chip").forEach(c=>c.classList.toggle("active",c===chip));render();
});
document.querySelectorAll("[data-close]").forEach(btn=>btn.addEventListener("click",()=>btn.closest("dialog").close()));
if(currentUser){$("loginBtn").textContent=currentUser.name.split(" ")[0];$("registerBtn").textContent="Account";}
render();
