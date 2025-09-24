// MOD 1: Configuração Azure OpenAI
// Se subi o codigo no github não esqueça de tirar as configurações do Azure API
const endpoint = "";
const apiKey = "";
const deployment = "";
const apiVersion = "";

// ELEMENTOS
const secaoConversa = document.getElementById("div_conversa");
const pergunta = document.getElementById("pergunta");
const form = document.querySelector("form");
const btnMicrophone = document.getElementById("btn_microphone");
const btnToggleDark = document.getElementById("btn_toggle_dark");
const botCharacter = document.getElementById("bot_character");
const tempRange = document.getElementById("temperature_range");
const tempValue = document.getElementById("temperature_value");

// VARS
let recognition = null;
let recognizing = false;
let currentTemperature = parseFloat(tempRange.value);
tempValue.textContent = currentTemperature.toFixed(1);

// MOD 2: Dark mode
btnToggleDark.addEventListener("click", () => {
    document.body.classList.toggle("dark");
    btnToggleDark.textContent = document.body.classList.contains("dark") ? "☀️" : "🌙";
});

// MOD 6: Slider temperatura
tempRange.addEventListener("input", e => {
    currentTemperature = parseFloat(e.target.value);
    tempValue.textContent = currentTemperature.toFixed(1);
});

// MOD 3: Microfone
function setupRecognition() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;
    recognition = new SR();
    recognition.lang = "pt-BR";
    recognition.onresult = e => {
        const text = e.results[0][0].transcript;
        pergunta.value = text;
        handleSubmitMessage(text);
    };
    recognition.onend = () => recognizing = false;
}
setupRecognition();

btnMicrophone.addEventListener("click", () => {
    if (!recognition) return;
    if (!recognizing) { recognition.start(); recognizing = true; }
    else { recognition.stop(); recognizing = false; }
});

// MOD 4: Fala
function speak(text) {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "pt-BR";
    window.speechSynthesis.speak(u) ;
}

// Helpers
function scrollBottom() { secaoConversa.scrollTop = secaoConversa.scrollHeight; }
function escapeHtml(s) { return s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

// MOD 7: mensagens mantendo estrutura
function addMessage(className, text, isError=false) {
    if (className==="div_card_conversa_usuario") {
        const div = document.createElement("div");
        div.className="div_card_conversa"; div.id=className;
        const p=document.createElement("p"); p.innerHTML=escapeHtml(text);
        div.appendChild(p); secaoConversa.appendChild(div);
    } else {
        const div = document.createElement("div");
        div.className="div_card_conversa"; div.id="div_card_conversa_chat";
        const btn=document.createElement("button");
        btn.className="bot-audio-btn"; btn.innerHTML="🔊"; btn.onclick=()=>speak(text);
        const p=document.createElement("p"); p.innerHTML=escapeHtml(text);
        if(isError) p.classList.add("message-error");
        const img=document.createElement("img"); img.id="img_bot"; img.src="../assets/img/bot.svg";
        div.append(btn,p,img); secaoConversa.appendChild(div);
    }
    scrollBottom();
}

// MOD 5 + 9: chamada API com personalidades e erros
async function callAzure(msg) {
    let system="";
    if(botCharacter.value==="friendly") system="Você é um atendente simpático.";
    if(botCharacter.value==="crazy_chef") system="Você é um chef maluco.";
    if(botCharacter.value==="gourmet_critic") system="Você é um crítico gourmet.";

    const body={
        messages:[
            {role:"system",content:system},
            {role:"user",content:msg}
        ],
        max_tokens:500,
        temperature:currentTemperature
    };

    try{
        const res=await fetch(`${endpoint}/openai/deployments/${deployment}/chat/completions?api-version=${apiVersion}`,{
            method:"POST",headers:{"Content-Type":"application/json","api-key":apiKey},body:JSON.stringify(body)
        });
        if(!res.ok){ const t=await res.text(); addMessage("div_card_conversa_chat",`Erro: ${res.status} - ${t}`,true); return; }
        const data=await res.json();
        const content=data.choices?.[0]?.message?.content||"Sem resposta.";
        addMessage("div_card_conversa_chat",content);
    }catch(e){
        addMessage("div_card_conversa_chat","Erro ao conectar: "+e.message,true);
    }
}

// Envio
function handleSubmitMessage(msg){
    if(!msg.trim()) return;
    addMessage("div_card_conversa_usuario",msg);
    callAzure(msg);
    pergunta.value="";
}
form.addEventListener("submit",e=>{e.preventDefault();handleSubmitMessage(pergunta.value);});
