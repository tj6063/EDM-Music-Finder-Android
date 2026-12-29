const API="https://api.audius.co/v1";
const API_HOSTS=[API,"https://discoveryprovider.audius.co/v1"];
let activeSearchController=null, searchRequestId=0;
const GENRES=[["House","house"],["Techno","techno"],["Trance","trance"],["Dubstep","dubstep"],["Drum & Bass","drum and bass"],["Progressive House","progressive house"],["Melodic Techno","melodic techno"],["Hardstyle","hardstyle"],["Future Bass","future bass"],["EDM","EDM"],["Synthwave","synthwave"],["Ambient","ambient"]];
const PLATFORMS=[["SoundCloud","Creator uploads and mixes","https://soundcloud.com/search/sounds?q="],["Bandcamp","Artist releases and name-your-price music","https://bandcamp.com/search?q="],["Beatport","Electronic music store","https://www.beatport.com/search?q="],["YouTube","Official videos, mixes and DJ sets","https://www.youtube.com/results?search_query="],["Spotify","Streaming catalogue","https://open.spotify.com/search/"],["Audius","Open music streaming catalogue","https://audius.co/search/"],["Mixcloud","DJ mixes and radio shows","https://www.mixcloud.com/search/?q="],["Traxsource","House and underground music store","https://www.traxsource.com/search?term="],["Juno Download","Electronic music store","https://www.junodownload.com/search/?q="],["Skint Records","Electronic music label","https://www.google.com/search?q=Skint+Records+"]];
const $=id=>document.getElementById(id),audio=$("audio");
const state={tracks:[],current:null,view:"discover",genre:"",query:"",favorites:new Set(JSON.parse(localStorage.getItem("pulse-favorites")||"[]")),playlist:new Set(JSON.parse(localStorage.getItem("pulse-playlist")||"[]")),apiKey:localStorage.getItem("pulse-audius-key")||"",loading:false};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const duration=s=>{s=Math.max(0,Number(s)||0);return Math.floor(s/60)+":"+String(Math.floor(s%60)).padStart(2,"0")};
function headers(){return state.apiKey?{"x-api-key":state.apiKey}:{}}
async function api(path,signal){
  let lastError;
  for(const host of API_HOSTS){
    try{
      const r=await fetch(host+path,{headers:headers(),signal});
      if(!r.ok){lastError=new Error("Music service returned "+r.status);continue}
      const j=await r.json();
      if(j.data===undefined)throw new Error("Unexpected response from music service");
      return j.data;
    }catch(e){if(e.name==="AbortError")throw e;lastError=e}
  }
  throw lastError||new Error("Music search is temporarily unavailable. Please try again.");
}
function art(t){const a=t.artwork;if(typeof a==="string")return a;if(a&&typeof a==="object")return a["480x480"]||a["150x150"]||a["1000x1000"]||"";return ""}
function streamUrl(t){return API+"/tracks/"+encodeURIComponent(t.id)+"/stream?app_name=PulseEDM"}
function normalize(t){return {...t,id:String(t.id),artist:t.user?.name||t.artist||"Audius artist",art:art(t),duration:Number(t.duration)||0,permalink:t.permalink||"https://audius.co"}}
function renderGenres(){$("genreNav").innerHTML=GENRES.map(g=>'<button class="genre-link '+(state.genre===g[0]?"selected":"")+'" data-genre="'+esc(g[0])+'"><span class="genre-emoji">♫</span>'+esc(g[0])+'</button>').join("");$("genreCards").innerHTML=GENRES.slice(0,6).map(g=>'<button class="genre-card '+(state.genre===g[0]?"selected":"")+'" data-genre="'+esc(g[0])+'"><span class="g-icon">♫</span><strong>'+esc(g[0])+'</strong><small>Explore sounds ↗</small></button>').join("")}
function renderPlatforms(q="EDM"){$("platformGrid").innerHTML=PLATFORMS.map((p,i)=>'<a class="platform-card" href="'+p[2]+encodeURIComponent(q||"EDM")+'" target="_blank" rel="noopener noreferrer"><span class="platform-number">'+String(i+1).padStart(2,"0")+'</span><span class="platform-copy"><strong>'+esc(p[0])+'</strong><small>'+esc(p[1])+'</small></span><span class="platform-arrow">↗</span></a>').join("")}
function visibleTracks(){let a=state.tracks;if(state.view==="favorites")a=a.filter(t=>state.favorites.has(t.id));if(state.view==="playlist")a=a.filter(t=>state.playlist.has(t.id));return a}
function renderTracks(){const list=visibleTracks();$("trackList").innerHTML=list.map((t,i)=>'<div class="track-row '+(state.current?.id===t.id?"playing":"")+'"><span class="track-num">'+String(i+1).padStart(2,"0")+'</span><div class="track-cover" style="'+(t.art?'background-image:url(\\''+esc(t.art)+'\\')':"")+'">♫</div><div class="track-info"><strong title="'+esc(t.title)+'">'+esc(t.title||"Untitled track")+'</strong><span>'+esc(t.artist)+'</span></div><span class="track-genre">'+(t.is_downloadable?"DOWNLOADABLE":"AUDIO STREAM")+'</span><span class="track-duration">'+duration(t.duration)+'</span><button class="track-action '+(state.favorites.has(t.id)?"is-fav":"")+'" data-fav="'+esc(t.id)+'" title="Favourite">♥</button>'+(t.is_downloadable?'<button class="track-action" data-download="'+esc(t.id)+'" title="Download if permitted">↓</button>':"<span></span>")+'<button class="row-play" data-play="'+esc(t.id)+'" title="Play">'+(state.current?.id===t.id&&!audio.paused?"Ⅱ":"▶")+'</button></div>').join("");$("emptyState").classList.toggle("hidden",list.length>0);$("playlistCount").textContent=state.playlist.size}
function setView(v){state.view=v;document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.view===v));$("trackTitle").textContent=v==="favorites"?"Your favourites":v==="playlist"?"My playlist":state.genre||"Fresh discoveries";renderTracks()}
async function loadTracks(query="",mode="search"){
  const requestId=++searchRequestId;
  if(activeSearchController)activeSearchController.abort();
  const controller=new AbortController();
  activeSearchController=controller;
  const cleanQuery=(query||"").trim();
  $("status").textContent=cleanQuery?"Searching tracks and artists for “"+cleanQuery+"”…":"Loading fresh EDM discoveries…";
  $("trackList").innerHTML="";
  $("emptyState").classList.add("hidden");
  try{
    const path=mode==="trending"&&!cleanQuery
      ?"/tracks/trending?time=week&limit=30"
      :"/tracks/search?query="+encodeURIComponent(cleanQuery||"EDM")+"&limit=30&sort_method=relevant";
    const data=await api(path,controller.signal);
    if(requestId!==searchRequestId)return;
    state.tracks=(Array.isArray(data)?data:[]).filter(t=>t&&t.id&&t.is_streamable!==false).map(normalize);
    $("status").textContent=state.tracks.length
      ?(cleanQuery?"Search results for “"+cleanQuery+"”":"Fresh discoveries")+" · "+state.tracks.length+" streamable tracks"
      :(cleanQuery?"No matching tracks found for “"+cleanQuery+"”. Try the artist name or a shorter search.":"No tracks available right now. Please refresh.");
    renderTracks();
  }catch(e){
    if(e.name==="AbortError"||requestId!==searchRequestId)return;
    $("status").textContent=e.message+" Check your connection or add a free Audius API key in ⚙ Settings.";
    $("emptyState").classList.remove("hidden");
  }finally{
    if(requestId===searchRequestId)activeSearchController=null;
  }
}
function playTrack(t){if(!t)return;state.current=t;audio.pause();audio.src=streamUrl(t);audio.load();$("nowTitle").textContent=t.title||"Unknown track";$("nowArtist").textContent=t.artist;$("playerCover").style.backgroundImage=t.art?'url("'+esc(t.art)+'")':"";$("playerCover").textContent=t.art?"":"♫";$("playBtn").textContent="Ⅱ";renderTracks();audio.play().then(()=>{$("status").textContent="Now streaming from Audius · "+t.artist}).catch(()=>{$("status").textContent="Playback was blocked or this track is unavailable. Try another track.";$("playBtn").textContent="▶"})}
function playRelative(delta){const a=visibleTracks();if(!a.length)return;let i=a.findIndex(t=>t.id===state.current?.id);playTrack(a[(i+delta+a.length)%a.length])}
function toggle(set,id,key){set.has(id)?set.delete(id):set.add(id);localStorage.setItem(key,JSON.stringify([...set]));renderTracks()}
async function downloadTrack(t){if(!t?.is_downloadable)return;$("status").textContent="Opening artist-enabled download…";try{const r=await fetch(API+"/tracks/"+encodeURIComponent(t.id)+"/download?app_name=PulseEDM",{headers:headers(),redirect:"follow"});if(!r.ok)throw new Error("Download is unavailable for this track.");const b=await r.blob(),u=URL.createObjectURL(b),a=document.createElement("a");a.href=u;a.download=(t.title||"track")+".mp3";a.click();URL.revokeObjectURL(u);$("status").textContent="Download started."}catch(e){$("status").textContent=e.message+" Open the artist's Audius page to check download options."}}
function chooseGenre(n){state.genre=n;state.query="";$("searchInput").value="";setView("discover");$("trackTitle").textContent=n;$("trackEyebrow").textContent="EDM GENRE";renderGenres();loadTracks(n.toLowerCase())}
let searchTimer;
$("searchInput").addEventListener("input",e=>{const q=e.target.value.trim();state.query=q;renderPlatforms(q||"EDM");clearTimeout(searchTimer);searchTimer=setTimeout(()=>{state.genre="";setView("discover");loadTracks(q||"EDM")},220)});
document.addEventListener("click",e=>{const p=e.target.closest("[data-play]");if(p){playTrack(state.tracks.find(t=>t.id===p.dataset.play));return}const f=e.target.closest("[data-fav]");if(f){toggle(state.favorites,f.dataset.fav,"pulse-favorites");return}const d=e.target.closest("[data-download]");if(d){downloadTrack(state.tracks.find(t=>t.id===d.dataset.download));return}const g=e.target.closest("[data-genre]");if(g){chooseGenre(g.dataset.genre);return}const n=e.target.closest("[data-view]");if(n){setView(n.dataset.view);return}});
$("favoritesNav").addEventListener("click",()=>setView("favorites"));
$("apiKeyBtn").addEventListener("click",()=>{const key=prompt("Paste your free Audius API key. Get one at https://api.audius.co/plans. Leave blank to remove it.",state.apiKey);if(key===null)return;state.apiKey=key.trim();if(state.apiKey)localStorage.setItem("pulse-audius-key",state.apiKey);else localStorage.removeItem("pulse-audius-key");loadTracks(state.query||state.genre||"EDM")});
$("refreshBtn").addEventListener("click",()=>loadTracks(state.query||state.genre||"EDM",state.query||state.genre?"search":"trending"));
$("resetBtn").addEventListener("click",()=>{state.query="";state.genre="";$("searchInput").value="";setView("discover");renderGenres();loadTracks("","trending")});
$("exploreBtn").addEventListener("click",()=>$("tracksSection").scrollIntoView({behavior:"smooth"}));
$("playBtn").addEventListener("click",()=>{if(!state.current){const t=visibleTracks()[0];if(t)playTrack(t);return}if(audio.paused)audio.play().then(()=>$("playBtn").textContent="Ⅱ").catch(()=>$("playBtn").textContent="▶");else audio.pause()});
$("prevBtn").addEventListener("click",()=>playRelative(-1));$("nextBtn").addEventListener("click",()=>playRelative(1));
$("playerFav").addEventListener("click",()=>{if(state.current)toggle(state.favorites,state.current.id,"pulse-favorites")});
$("queueBtn").addEventListener("click",()=>{if(state.current)toggle(state.playlist,state.current.id,"pulse-playlist")});
$("volume").addEventListener("input",e=>audio.volume=Number(e.target.value));audio.volume=.8;
audio.addEventListener("timeupdate",()=>{if(audio.duration){$("progress").value=audio.currentTime/audio.duration*100;$("currentTime").textContent=duration(audio.currentTime);$("duration").textContent=duration(audio.duration)}});
$("progress").addEventListener("input",e=>{if(audio.duration)audio.currentTime=Number(e.target.value)/100*audio.duration});
audio.addEventListener("ended",()=>playRelative(1));audio.addEventListener("pause",()=>{if(state.current)$("playBtn").textContent="▶";renderTracks()});audio.addEventListener("play",()=>{$("playBtn").textContent="Ⅱ";renderTracks()});
audio.addEventListener("error",()=>{if(state.current){$("status").textContent="This track could not be streamed. Try another track or open the artist's Audius page.";$("playBtn").textContent="▶"}});
document.addEventListener("keydown",e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k"){e.preventDefault();$("searchInput").focus()}});
renderGenres();renderPlatforms();loadTracks("","trending");
