import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";

import {

getDatabase,
ref,
onValue,
push,
runTransaction,
get,
set,
remove

} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-database.js";

const firebaseConfig={

apiKey:"AIzaSyAxxvbQlbvqtedhoicrijzAlljIjKeejWw",

authDomain:"grind-treager.firebaseapp.com",

databaseURL:"https://grind-treager-default-rtdb.firebaseio.com",

projectId:"grind-treager",

storageBucket:"grind-treager.firebasestorage.app",

messagingSenderId:"236334920342",

appId:"1:236334920342:web:5ae959f81b41541f5608b7"

};

const app=initializeApp(firebaseConfig);

const db=getDatabase(app);
const database=db;
const auth=getAuth(app);

const newsContainer=document.getElementById("newsContainer");

const featuredImage=document.getElementById("featuredImage");

const featuredCategory=document.getElementById("featuredCategory");

const featuredTitle=document.getElementById("featuredTitle");

const featuredDescription=document.getElementById("featuredDescription");

const featuredBtn=document.getElementById("featuredBtn");

const breakingNews=document.getElementById("breakingNews");


const loader=document.querySelector("#newsContainer .empty-news");

const searchInput=document.getElementById("newsSearch");

const categoryButtons=document.querySelectorAll(".category-btn");

let allNews=[];

let selectedCategory="All";

categoryButtons.forEach(btn=>{

btn.onclick=()=>{

categoryButtons.forEach(x=>x.classList.remove("active"));

btn.classList.add("active");

selectedCategory=btn.innerText;

renderNews();

};

});

searchInput.addEventListener("input",()=>{

renderNews();

});
// ======================================
// LOAD NEWS
// ======================================


async function loadNews() {
    try {
        const response = await fetch(
            `${firebaseConfig.databaseURL}/news.json`,
            { cache: "no-store" }
        );

        if (!response.ok) {
            throw new Error(`Firebase HTTP ${response.status}`);
        }

        const data = await response.json();

        allNews = data
            ? Object.entries(data).map(([id, item]) => ({
                id,
                ...item
            }))
            : [];

        allNews.sort((a, b) =>
            (b.publishTime || 0) - (a.publishTime || 0)
        );

        renderNews();
        loadBreaking();

        const articleId = new URLSearchParams(location.search).get("id");

        if (articleId) {
            const article = allNews.find(item => item.id === articleId);
            if (article) {
                showNewsArticle(article);
            }
        }

        loader.style.display = "none";

    } catch (error) {
        console.error("News loading failed:", error);

        newsContainer.innerHTML =
            `<div class="empty-news">Unable to load news: ${error.message}</div>`;

        breakingNews.textContent = "Breaking News unavailable";
        loader.style.display = "none";
    }
}
// ======================================
// RENDER NEWS
// ======================================

function renderNews(){

newsContainer.innerHTML="";

const keyword=searchInput.value.toLowerCase();

const filtered=allNews.filter(item=>{

const categoryOk=

selectedCategory==="All"

||

(item.category||"")==selectedCategory;

const searchOk=

(item.title||"")

.toLowerCase()

.includes(keyword)

||

(item.description||"")

.toLowerCase()

.includes(keyword);

return categoryOk&&searchOk;

});

if(filtered.length===0){

newsContainer.innerHTML=`
<div class="empty-news">
No News Found
</div>
`;

return;

}

filtered.forEach(item=>{

newsContainer.innerHTML+=`

<div class="news-card">

<img
src="${item.image || 'logo.png'}"
alt="${item.title}">

<div class="news-body">

<div class="news-category">

${item.category||"NEWS"}

</div>

<h2 class="news-title">

${item.title||""}

</h2>

<p class="news-desc">

${item.description||""}

</p>

<a
class="news-btn"
href="${item.localStory ? '#storyModal' : 'news.html?id=' + encodeURIComponent(item.id)}" data-local-story="${item.localStory ? 'true' : 'false'}" data-news-id="${item.localStory ? '' : item.id}">

<i class="ri-article-line"></i>

Read Full Story

</a>

</div>

</div>

`;

});

}

// ======================================
// FEATURED NEWS
// ======================================

function loadFeatured(){

const featured=

allNews.find(item=>item.featured===true)

||

allNews[0];

if(!featured) return;

// Keep the original Top Story image from news.html.

featuredCategory.innerHTML=

`<i class="ri-star-fill"></i> ${featured.category||"NEWS"}`;

featuredTitle.textContent=

featured.title||"Featured News";

featuredDescription.textContent=

featured.description||"";

featuredBtn.href="#";

}


// ======================================
// BREAKING NEWS
// ======================================

function loadBreaking(){

const breaking=

allNews.filter(item=>item.breaking===true);

if(breaking.length){

breakingNews.innerHTML=

breaking.map(item=>

`<i class="ri-megaphone-fill"></i> ${item.title}`

).join("&nbsp;&nbsp;&nbsp;•&nbsp;&nbsp;&nbsp;");

}else{

breakingNews.innerHTML=

`<i class="ri-megaphone-fill"></i> Latest GT ESPORTS INDIA Tournament Updates`;

}

}


// ======================================
// TRENDING NEWS
// ======================================




// ======================================
// VIDEOS
// ======================================


// ======================================
// VIEW COUNTER
// ======================================

window.increaseViews=function(id){

const viewRef=

ref(db,"news/"+id+"/views");

runTransaction(viewRef,(value)=>{

return (value||0)+1;

});

};


// =========================================================
// GT ESPORTS INDIA STORY POPUP
// =========================================================

const storyModal=document.getElementById("storyModal");

const closeStory=document.getElementById("closeStory");

function openStory(){

storyModal.classList.add("active");

document.body.style.overflow="hidden";

}

const storyHeader = storyModal.querySelector(".story-header");
const storyBody = storyModal.querySelector(".story-body");
const storyHeading = storyModal.querySelector(".story-info h1");
const storySubtitle = storyModal.querySelector(".story-info p");
const storyBanner = storyModal.querySelector(".story-banner img");

const originalHeading = storyHeading.textContent;
const originalSubtitle = storySubtitle.textContent;
const originalBanner = storyBanner.src;

let dynamicArticle = null;

function showNewsArticle(article) {
    if (!article) return;

    dynamicArticle = article;

    storyHeading.textContent = article.title || "GT ESPORTS INDIA";
    storySubtitle.textContent = article.description || "";
    storyBanner.src = article.image || originalBanner;

    let content = document.getElementById("dynamicNewsContent");

    if (!content) {
        content = document.createElement("div");
        content.id = "dynamicNewsContent";
        content.className = "story-body";
        storyHeader.insertAdjacentElement("afterend", content);
    }

    content.style.display = "block";
    storyBody.style.display = "none";

    content.innerHTML = "";

    const category = document.createElement("div");
    category.className = "story-badge";
    category.textContent = article.category || "NEWS";

    const heading = document.createElement("h2");
    heading.textContent = article.title || "";

    const description = document.createElement("p");
    description.textContent = article.description || "";

    const story = document.createElement("div");
    story.className = "dynamic-article-text";
    story.style.whiteSpace = "pre-wrap";
    story.textContent = article.story || "";

    content.append(category, heading, description, story);

    document.title = (article.seoTitle || article.title) + " | GT ESPORTS INDIA";

    document.querySelector('meta[name="description"]')
        ?.setAttribute("content", article.metaDescription || article.description || "");

    document.querySelector('meta[property="og:title"]')
        ?.setAttribute("content", article.seoTitle || article.title || "");

    document.querySelector('meta[property="og:description"]')
        ?.setAttribute("content", article.metaDescription || article.description || "");

    const articleUrl = window.location.origin + "/news.html?id=" + encodeURIComponent(article.id);
    const articleImage = article.image || originalBanner;
    const articleDescription = article.metaDescription || article.description || "";
    const articleTitle = article.seoTitle || article.title || "GT ESPORTS INDIA";

    document.querySelector('link[rel="canonical"]')
        ?.setAttribute("href", articleUrl);
    document.querySelector('meta[property="og:url"]')
        ?.setAttribute("content", articleUrl);
    document.querySelector('meta[name="twitter:title"]')
        ?.setAttribute("content", articleTitle);
    document.querySelector('meta[name="twitter:description"]')
        ?.setAttribute("content", articleDescription);
    document.querySelector('meta[name="twitter:image"]')
        ?.setAttribute("content", articleImage);

    openStory();
}

function restoreJourney() {
    dynamicArticle = null;

    const content = document.getElementById("dynamicNewsContent");
    if (content) content.style.display = "none";

    storyBody.style.display = "";
    storyHeading.textContent = originalHeading;
    storySubtitle.textContent = originalSubtitle;
    storyBanner.src = originalBanner;
    document.title = "GT ESPORTS INDIA | Official News";
}

document.addEventListener("click", e => {
    const link = e.target.closest(".news-btn");
    if (!link) return;

    if (link.dataset.localStory === "true") {
        e.preventDefault();
        restoreJourney();
        openStory();
        return;
    }

    const id = link.dataset.newsId;
    if (!id) return;

    e.preventDefault();

    const article = allNews.find(item => item.id === id);
    if (!article) return;

    history.pushState({}, "", "news.html?id=" + encodeURIComponent(id));
    showNewsArticle(article);
});

function closeStoryModal(){

storyModal.classList.remove("active");

document.body.style.overflow="";

}

closeStory.addEventListener("click",closeStoryModal);

storyModal.addEventListener("click",(e)=>{

if(e.target===storyModal){

closeStoryModal();

}

});

document.addEventListener("keydown",(e)=>{

if(e.key==="Escape"){

closeStoryModal();

}

});

// =========================================================
// READ FULL STORY BUTTON
// =========================================================

featuredBtn.addEventListener("click",(e)=>{

e.preventDefault();

openStory();

});

// =========================================================
// GT ESPORTS INDIA STORY - PART 1
// =========================================================

document.getElementById("storyJourney").innerHTML=`

<h2>

<i class="ri-flag-line"></i>

The Journey Begins

</h2>

<p>

Every great journey begins with a dream, and GT ESPORTS INDIA is no exception. What started as a simple vision among passionate gamers gradually became a disciplined esports family determined to build something meaningful. We did not have famous names, expensive devices, or a large community supporting us in the beginning. What we had was belief, dedication, and the courage to keep moving forward regardless of every obstacle that stood in our way.

</p>

<p>

There were countless days filled with hard work, endless practice sessions, difficult defeats, and moments where success felt far beyond our reach. Instead of giving up, every setback became another lesson. Every defeat taught us something new. Every mistake helped us improve. Every victory reminded us that persistence always creates opportunities for those who refuse to quit.

</p>

<p>

GT ESPORTS INDIA is more than just a Free Fire esports team. It represents friendship, discipline, trust, teamwork, and continuous improvement. Every member contributes toward one common objective—to become better than yesterday while respecting both teammates and opponents.

</p>

<div class="story-highlight">

<i class="ri-double-quotes-l"></i>

<span>

"Success is never built in a single day. It is created through thousands of small improvements repeated every single day."

</span>

</div>

`;
// =========================================================
// GT ESPORTS INDIA STORY - PART 2
// =========================================================

document.getElementById("storyStruggle").innerHTML=`

<h2>

<i class="ri-sword-line"></i>

Our Struggles

</h2>

<p>

Every successful esports organization has a story that begins with challenges, and GT ESPORTS INDIA is no different. Our journey was never easy. We started without fame, without expensive gaming setups, and without thousands of supporters behind us. What we had was a dream, a strong mindset, and the determination to build something meaningful from the ground up.

</p>

<p>

In the early days, we faced many difficulties. Building a disciplined team, finding dedicated players, improving communication, organizing practice sessions, and learning from every mistake required patience and commitment. There were moments when defeats were more common than victories, but instead of breaking us, they made us stronger.

</p>

<p>

Every loss became a lesson. Every criticism became motivation. Every obstacle became another step toward improvement. We realized that success in esports is not achieved overnight—it is earned through consistency, discipline, teamwork, and countless hours of hard work.

</p>

<div class="story-points">

<div class="story-point">

<i class="ri-checkbox-circle-line"></i>

<div>

<h3>Never Giving Up</h3>

<p>

No matter how difficult the situation became, we always chose to move forward instead of quitting.

</p>

</div>

</div>

<div class="story-point">

<i class="ri-checkbox-circle-line"></i>

<div>

<h3>Learning From Every Defeat</h3>

<p>

Every match taught us valuable lessons that helped us become stronger and smarter as a team.

</p>

</div>

</div>

<div class="story-point">

<i class="ri-checkbox-circle-line"></i>

<div>

<h3>Growing Together</h3>

<p>

Our biggest strength has always been unity, trust, and supporting each other through every challenge.

</p>

</div>

</div>

</div>

`;
// =========================================================
// GT ESPORTS INDIA STORY - PART 3
// =========================================================

document.getElementById("storyTeam").innerHTML=`

<h2>

<i class="ri-team-line"></i>

Meet Our Team

</h2>

<p>

GT ESPORTS INDIA is built on trust, teamwork, communication, and discipline. Every player has a unique responsibility, but together we fight as one united squad. Every victory belongs to the team, and every challenge is faced together.

</p>

<div class="team-grid">

<div class="team-card">

<i class="ri-crosshair-2-line"></i>

<h3>GT DRAYX</h3>

<h4>Team Leader • Sniper</h4>

<p>

The strategic mind of GT ESPORTS INDIA. Responsible for leadership, tactical decisions, rotations, communication, and keeping the team united under pressure.

</p>

</div>

<div class="team-card">

<i class="ri-sword-line"></i>

<h3>JORD ANSU</h3>

<h4>Primary Rusher</h4>

<p>

The aggressive frontline player who creates opportunities through confident pushes and fearless engagements while maintaining team coordination.

</p>

</div>

<div class="team-card">

<i class="ri-shield-check-line"></i>

<h3>JORD ROHAN </h3>

<h4>Assault Specialist</h4>

<p>

Provides stability during difficult fights, supports teammates in crucial moments, and adapts quickly to changing situations on the battlefield.

</p>

</div>

<div class="team-card">

<i class="ri-flashlight-line"></i>

<h3>CMX NAXXXI</h3>

<h4>Support Player</h4>

<p>

Focused on communication, positioning, utilities, and helping teammates maintain control throughout every stage of the match.

</p>

</div>

<div class="team-card">

<i class="ri-award-line"></i>

<h3>JORD ANJAN</h3>

<h4>All-Rounder</h4>

<p>

A flexible player capable of adapting to different situations and contributing wherever the team needs support the most.

</p>

</div>

</div>

`;
// =========================================================
// GT ESPORTS INDIA STORY - PART 4
// =========================================================

document.getElementById("storyStrategy").innerHTML=`

<h2>

<i class="ri-focus-3-line"></i>

Our Strategy

</h2>

<p>

Victory is never achieved by individual skill alone. At GT ESPORTS INDIA, every match is approached with preparation, discipline, teamwork, and adaptability. We believe that clear communication and coordinated decision-making are the foundation of consistent performance.

</p>

<div class="strategy-grid">

<div class="strategy-card">

<i class="ri-message-3-line"></i>

<h3>

Communication

</h3>

<p>

Every important call is shared instantly. Information is treated as one of our strongest weapons, helping every teammate make better decisions during intense situations.

</p>

</div>

<div class="strategy-card">

<i class="ri-route-line"></i>

<h3>

Rotations

</h3>

<p>

We carefully plan movements across the map, avoid unnecessary risks, and rotate based on the zone, available resources, and enemy positioning.

</p>

</div>

<div class="strategy-card">

<i class="ri-crosshair-2-line"></i>

<h3>

Positioning

</h3>

<p>

Rather than relying only on aggressive fights, we focus on maintaining advantageous positions that maximize survival and create better opportunities.

</p>

</div>

<div class="strategy-card">

<i class="ri-team-line"></i>

<h3>

Teamwork

</h3>

<p>

No player fights alone. Every push, retreat, revive, and engagement is based on trust, coordination, and supporting one another.

</p>

</div>

<div class="strategy-card">

<i class="ri-shield-check-line"></i>

<h3>

Discipline

</h3>

<p>

We remain patient under pressure, avoid unnecessary mistakes, and follow team plans instead of making emotional decisions.

</p>

</div>

<div class="strategy-card">

<i class="ri-refresh-line"></i>

<h3>

Adaptability

</h3>

<p>

Every match is different. We continuously adapt to changing situations, learning from every experience to improve our future performance.

</p>

</div>

</div>

<div class="strategy-quote">

<i class="ri-double-quotes-l"></i>

<p>

"A strong team is not defined by five powerful individuals, but by five players who trust one another and work together toward the same objective."

</p>

</div>

`;
// =========================================================
// GT ESPORTS INDIA STORY - PART 5
// =========================================================

document.getElementById("storyInspiration").innerHTML=`

<h2>

<i class="ri-shield-star-line"></i>

Our Inspiration

</h2>

<p>

Every successful team needs more than mechanical skill. It needs leadership, discipline, patience, planning, and the ability to make the right decision under pressure. These values shape the identity of GT ESPORTS INDIA and influence how we approach every match.

</p>

<p>

Our team is inspired by the leadership qualities associated with Khalid ibn al-Walid (RA). We admire his discipline, strategic thinking, adaptability, courage, and ability to unite people toward a common objective. While esports and history are very different, these timeless principles motivate how we prepare, communicate, and compete together with respect and sportsmanship.

</p>

<div class="inspiration-grid">

<div class="inspiration-card">

<i class="ri-medal-line"></i>

<h3>

Discipline

</h3>

<p>

Consistent practice, respect for teammates, and commitment to improvement form the foundation of our team.

</p>

</div>

<div class="inspiration-card">

<i class="ri-lightbulb-flash-line"></i>

<h3>

Strategic Thinking

</h3>

<p>

Every decision is based on planning, map awareness, information, and teamwork rather than emotion.

</p>

</div>

<div class="inspiration-card">

<i class="ri-refresh-line"></i>

<h3>

Adaptability

</h3>

<p>

Every match is different. We adjust our strategy according to the zone, opponents, and changing situations.

</p>

</div>

<div class="inspiration-card">

<i class="ri-group-line"></i>

<h3>

Unity

</h3>

<p>

Success comes when every player trusts the team and works toward one shared objective.

</p>

</div>

</div>

<div class="story-highlight">

<i class="ri-double-quotes-l"></i>

<span>

"Leadership is not about commanding others. It is about earning trust, making responsible decisions, and leading by example."

</span>

</div>

`;
// =========================================================
// GT ESPORTS INDIA STORY - PART 6
// =========================================================

document.getElementById("storyVision").innerHTML=`

<h2>

<i class="ri-rocket-line"></i>

Our Vision

</h2>

<p>

GT ESPORTS INDIA was created with a vision that goes beyond simply winning matches. Our goal is to build a professional esports organization where every player has the opportunity to learn, improve, and grow together. We believe that real success is achieved through discipline, respect, consistency, and teamwork rather than individual recognition alone.

</p>

<p>

We aim to create an environment where players challenge each other to become better every day, where every practice session has a purpose, and where every tournament becomes another step toward reaching higher levels of competitive esports.

</p>

<div class="vision-grid">

<div class="vision-card">

<i class="ri-trophy-line"></i>

<h3>

Competitive Excellence

</h3>

<p>

Compete fearlessly in tournaments while continuously improving our gameplay, teamwork, and decision-making.

</p>

</div>

<div class="vision-card">

<i class="ri-team-line"></i>

<h3>

Strong Community

</h3>

<p>

Build an esports community where players support one another with respect, positivity, and professionalism.

</p>

</div>

<div class="vision-card">

<i class="ri-graduation-cap-line"></i>

<h3>

Continuous Learning

</h3>

<p>

Study every match, learn from every mistake, and never stop improving as individuals and as a team.

</p>

</div>

<div class="vision-card">

<i class="ri-medal-2-line"></i>

<h3>

Professional Standards

</h3>

<p>

Represent GT ESPORTS INDIA with discipline, sportsmanship, integrity, and respect in every competition.

</p>

</div>

</div>

<h2 style="margin-top:50px;">

<i class="ri-earth-line"></i>

The Future

</h2>

<p>

Our journey is still in its early chapters. Every tournament, every scrim, every practice session, and every challenge prepares us for something greater. We understand that becoming one of the strongest esports organizations requires patience, consistency, and years of dedication. We are committed to that journey.

</p>

<p>

GT ESPORTS INDIA will continue working to improve our players, organize professional tournaments, support the esports community, and inspire future competitors who share the same passion for gaming.

</p>

<div class="story-highlight">

<i class="ri-double-quotes-l"></i>

<span>

"Our story is still being written. Every match is another chapter. Every challenge is another opportunity. The best pages are yet to come."

</span>

</div>

`;
// =========================================================
// GT ESPORTS INDIA STORY - FINAL PART
// =========================================================

document.getElementById("storyFuture").innerHTML=`

<h2>

<i class="ri-history-line"></i>

Our Journey Timeline

</h2>

<div class="timeline">

<div class="timeline-item">

<div class="timeline-icon">

<i class="ri-flag-line"></i>

</div>

<div class="timeline-content">

<h3>The Beginning</h3>

<p>

A simple dream turned into the foundation of GT ESPORTS INDIA. A few passionate players came together with one objective—to build something meaningful.

</p>

</div>

</div>

<div class="timeline-item">

<div class="timeline-icon">

<i class="ri-sword-line"></i>

</div>

<div class="timeline-content">

<h3>Facing Challenges</h3>

<p>

We experienced defeats, difficult moments, and countless lessons. Instead of giving up, we transformed every obstacle into motivation.

</p>

</div>

</div>

<div class="timeline-item">

<div class="timeline-icon">

<i class="ri-team-line"></i>

</div>

<div class="timeline-content">

<h3>Building Our Family</h3>

<p>

GT DRAYX, GT ANSU, GT ROHAN CMX, GT NAXXXI and GT ANJAN formed a team based on trust, communication and discipline.

</p>

</div>

</div>

<div class="timeline-item">

<div class="timeline-icon">

<i class="ri-trophy-line"></i>

</div>

<div class="timeline-content">

<h3>The Future</h3>

<p>

Our story is only beginning. Every tournament, every practice, and every challenge will become another step toward our ultimate goal.

</p>

</div>

</div>

</div>

<h2>

<i class="ri-star-line"></i>

Our Core Values

</h2>

<div class="vision-grid">

<div class="vision-card">

<i class="ri-shield-check-line"></i>

<h3>Discipline</h3>

<p>

We respect our teammates, our opponents, and the game itself.

</p>

</div>

<div class="vision-card">

<i class="ri-group-line"></i>

<h3>Teamwork</h3>

<p>

Every victory belongs to the team, not to one individual.

</p>

</div>

<div class="vision-card">

<i class="ri-lightbulb-line"></i>

<h3>Strategy</h3>

<p>

Planning, communication and smart decisions are our greatest strengths.

</p>

</div>

<div class="vision-card">

<i class="ri-fire-line"></i>

<h3>Passion</h3>

<p>

Gaming is not just entertainment for us—it is a commitment to continuous improvement.

</p>

</div>

</div>

<div class="story-ending">

<h2>

<i class="ri-medal-line"></i>

Thank You

</h2>

<p>

Every supporter, teammate, friend, and community member has become a part of our journey. Your encouragement motivates us to keep improving every single day.

</p>

<p>

GT ESPORTS INDIA is more than an esports team. It is a family built on trust, discipline, strategy, respect, and the belief that no dream is too big when people work together.

</p>

<div class="ending-quote">

<i class="ri-double-quotes-l"></i>

<span>

Together We Rise.<br>

Together We Fight.<br>

Together We Create History.

</span>

</div>

<div class="story-signature">

GT ESPORTS INDIA

</div>

</div>

`;

// ======================================
// START
// ======================================

loadNews();

function showToast(text){

const toast=document.getElementById("toast");

document.getElementById("toastText").textContent=text;

toast.classList.add("show");

setTimeout(()=>{

toast.classList.remove("show");

},2500);

}

// =========================================
// ARTICLE LIKE SYSTEM
// =========================================

const ARTICLE_ID = "featured_story";

// HTML Elements
const likeBtn = document.getElementById("likeBtn");
const likeIcon = document.getElementById("likeIcon");
const likeCount = document.getElementById("likeCount");

// Firebase Reference
const likesRef = ref(database, `newsArticle/${ARTICLE_ID}/likes`);

// ================================
// Listen for Authentication Changes
// ================================

onAuthStateChanged(auth, (user) => {

    // Live Like Count
    onValue(likesRef, (snapshot) => {

        const likes = snapshot.val() || {};

        likeCount.textContent = Object.keys(likes).length;

        if (user && likes[user.uid]) {

            likeIcon.classList.remove("ri-heart-3-line");
            likeIcon.classList.add("ri-heart-3-fill");
            likeIcon.classList.add("liked");

        } else {

            likeIcon.classList.remove("ri-heart-3-fill");
            likeIcon.classList.remove("liked");
            likeIcon.classList.add("ri-heart-3-line");

        }

    });

});

// ================================
// Like / Unlike
// ================================

likeBtn.addEventListener("click", async () => {

    const user = auth.currentUser;

    if (!user) {

        alert("Please login first.");
        return;

    }

    const userLikeRef = ref(
        database,
        `newsArticle/${ARTICLE_ID}/likes/${user.uid}`
    );

    try {

        const snap = await get(userLikeRef);

        if (snap.exists()) {

            await remove(userLikeRef);

        } else {

            await set(userLikeRef, true);

        }

    } catch (err) {

        console.error(err);
        alert("Something went wrong.");

    }

});
function timeAgo(time){

const seconds=Math.floor((Date.now()-time)/1000);

const minutes=Math.floor(seconds/60);

const hours=Math.floor(minutes/60);

const days=Math.floor(hours/24);

if(seconds<60){

return "Just now";

}

if(minutes<60){

return minutes+" min ago";

}

if(hours<24){

return hours+" hour ago";

}

if(days===1){

return "Yesterday";

}

return days+" days ago";

}


// =========================================
// COMMENT SYSTEM
// =========================================

const commentBtn = document.getElementById("commentBtn");
const commentsBox = document.getElementById("commentsBox");
const commentsList = document.getElementById("commentsList");
const sendComment = document.getElementById("sendComment");
const commentInput = document.getElementById("commentInput");
const commentCount = document.getElementById("commentCount");
const commentTitleCount = document.getElementById("commentTitleCount");

const commentsRef = ref(database, `newsArticle/${ARTICLE_ID}/comments`);

// Open / Close Comments

commentBtn.onclick = () => {

    commentsBox.classList.toggle("show");

};

// Live Comments

onValue(commentsRef, (snapshot) => {

    commentsList.innerHTML = "";

    const data = snapshot.val() || {};

    const arr = Object.entries(data);

    arr.reverse();

    commentCount.textContent = arr.length;
    commentTitleCount.textContent = arr.length;

    if(arr.length===0){

        commentsList.innerHTML=`
        <div class="comment-item">
        No comments yet.
        </div>`;
        return;

    }

    arr.forEach(([id,item])=>{

        commentsList.innerHTML+=`

<div class="comment-item">

<div class="comment-user">

${item.name}

</div>

<div class="comment-time">

${timeAgo(item.time)}

</div>

<div class="comment-message">

${item.message}

</div>

</div>

`;

    });

});

// Send Comment

sendComment.onclick = async ()=>{

    const user=auth.currentUser;

    if(!user){

        alert("Please login first.");

        return;

    }

    const text=commentInput.value.trim();

    if(text===""){

        alert("Write a comment.");

        return;

    }

    const newComment=push(commentsRef);

    await set(newComment,{

        uid:user.uid,

        name:user.displayName || "User",

        message:text,

        time:Date.now()

    });

    commentInput.value="";

};

commentInput.addEventListener("keydown",(e)=>{

if(e.key==="Enter" && !e.shiftKey){

e.preventDefault();

sendComment.click();

}

});


// =========================================
// SHARE ARTICLE
// =========================================

const shareBtn = document.getElementById("shareBtn");

shareBtn.addEventListener("click", async () => {

    const shareData = {

        title: "GT ESPORTS INDIA",

        text: "Read the complete story of GT ESPORTS INDIA.",

        url: window.location.href

    };

    try {

        if (navigator.share) {

            await navigator.share(shareData);

        } else {

            await navigator.clipboard.writeText(window.location.href);

            showToast("Article link copied.");

        }

    } catch (e) {

        console.log(e);

    }

});
