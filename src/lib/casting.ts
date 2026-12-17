import {
  GENDERS,
  SPECIALTIES,
} from "@/lib/constants";

export const MOODS = [
  "happy",
  "sad",
  "bold",
  "commercial",
] as const;

export type Mood = (typeof MOODS)[number];

export const SCRIPTS = {
  happy: [
    {
      id: "happy_01",
      title: "Zindagi Khoobsurat Hai",
      emotion: "Genuine happiness, warmth, excitement",
      performance: "Natural smile, expressive eyes, effortless delivery.",
      text: `Jaante ho, pehle mujhe lagta tha ki khush rehne ke liye kisi badi wajah ki zaroorat hoti hai. Koi achievement, koi special occasion, ya phir koi aisa insaan jo aapki zindagi badal de. Lekin ab samajh aaya hai ki khushi toh chhoti-chhoti cheezon mein hoti hai. Subah ki pehli chai, bina wajah aane wali hasi, apne pasandida gaane par yun hi jhoom lena... Aur sabse achhi baat? Ab main khush rehne ke liye kisi wajah ka intezaar nahi karti. Shayad isi ko jeena kehte hain.`,
    },
    {
      id: "happy_02",
      title: "Tumhe Ek Baat Bataun?",
      emotion: "Playful happiness, excitement, charm",
      performance: "Bright expressions, spontaneous laughter, lively delivery.",
      text: `Tumhe ek baat bataun? Aaj mere saath kuch bahut achha hua. Nahi, lottery nahi lagi! Aur na hi mujhe koi surprise gift mila. Bas... aaj main khud se mili. Kaafi waqt baad aaine mein khud ko dekha aur laga ki haan, yeh wahi ladki hai jo chhoti-chhoti baaton par hans diya karti thi. Pata nahi kab itni serious ho gayi thi. Lekin ab bas! Ab zindagi ko thoda kam seriously aur khud ko thoda zyada pyaar karne ka waqt aa gaya hai. Aur haan, aaj ki khushi ki wajah main khud hoon!`,
    },
  ],
  sad: [
    {
      id: "sad_01",
      title: "Ab Koi Shikayat Nahi",
      emotion: "Heartbreak, restrained sadness, emotional maturity",
      performance: "Controlled voice, subtle tears, meaningful pauses.",
      text: `Pata hai, sabse zyada takleef kab hoti hai? Jab aap kisi insaan se naraz bhi nahi reh paate aur uske paas wapas bhi nahi ja sakte. Maine bahut baar socha ki tumse baat karun, poochhun ki aakhir galti kahan hui thi. Lekin phir laga... har sawaal ka jawaab milna zaroori toh nahi hota. Kuch rishte bas khatam ho jaate hain. Bina kisi aakhri mulaqat ke, bina kisi alvida ke. Ab tumse koi shikayat nahi hai. Bas ek baat hai... kaash jo waqt tumhare saath bitaya, usmein khud ko bhi thoda waqt diya hota.`,
    },
    {
      id: "sad_02",
      title: "Main Theek Hoon",
      emotion: "Loneliness, vulnerability, suppressed pain",
      performance: "Almost conversational, voice breaking slightly towards the end.",
      text: `Sab poochte hain na, ki main theek hoon ya nahi. Aur main har baar keh deti hoon, haan, bilkul theek hoon. Lekin sach kahun? Kabhi-kabhi bahut mann karta hai ki koi dobara poochhe. Bina kisi jaldi ke. Bina sirf formalities ke. Koi baithe mere paas aur kahe ki aaj kuch bolne ki zaroorat nahi hai. Bas thodi der yahin reh sakte hain. Pata hai, insaan hamesha mazboot nahi rehna chahta. Kabhi-kabhi bas itna chahta hai ki koi uski khamoshi bhi samajh le. Shayad... aaj mujhe bhi wahi chahiye.`,
    },
  ],
  bold: [
    {
      id: "bold_01",
      title: "Nazar Hata Kar Toh Dekho",
      emotion: "Sensual confidence, playful seduction",
      performance: "Direct eye contact with the camera, controlled expressions, subtle smile and deliberate pauses.",
      text: `Ek baat bataun? Tumhari ek aadat mujhe bahut pasand hai. Jab bhi main tumhari taraf dekhti hoon, tum nazrein chura lete ho. Lekin mujhe pata hai... tum dekhna chahte ho. Toh aaj ek kaam karte hain. Main nazrein nahi jhukaungi, aur tum nazar hata kar toh dikhao. Waise bhi, har baat lafzon mein kehna zaroori nahi hota. Kabhi-kabhi ek nazar hi kaafi hoti hai... Hai na?`,
    },
    {
      id: "bold_02",
      title: "Kuch Raaz Rehne Do",
      emotion: "Mature sensuality, mystery, magnetic confidence",
      performance: "Soft voice, measured delivery, intimate conversational tone without overacting.",
      text: `Har baat jaan lena bhi zaroori hai kya? Kuch sawaal aise hote hain jinka jawaab mil jaaye, toh unka maza hi khatam ho jaata hai. Mujhe thoda anjaana rehna pasand hai. Thodi si shararat, thodi si khamoshi... aur kuch aisi baatein jo sirf mehsoos ki ja sakti hain. Tum mujhe samajhne ki koshish kar sakte ho. Lekin ek baat yaad rakhna... Main koi kitaab nahi hoon jise ek hi raat mein padh kar khatam kar doge.`,
    },
  ],
  commercial: [
    {
      id: "commercial_01",
      title: "Khud Par Bharosa",
      emotion: "Confidence, ambition, inspiration",
      performance: "Strong screen presence, clear articulation, confident delivery.",
      text: `Log kehte hain ki sapne dekhna aasaan hai, lekin unhe poora karna mushkil. Main kehti hoon, mushkil toh tab hota hai jab aap khud par bharosa karna chhod dete hain. Har din ek naya mauka lekar aata hai. Kuch naya seekhne ka, khud ko behtar banane ka, aur apni pehchaan banane ka. Main perfect nahi hoon. Lekin main har din pehle se behtar banne ki koshish zaroor karti hoon. Kyunki aakhir mein, meri kahaani ka sabse aham kirdaar main khud hoon.`,
    },
    {
      id: "commercial_02",
      title: "Ek Chhota Sa Faisla",
      emotion: "Persuasion, sophistication, friendly confidence",
      performance: "Professional presenter-style delivery, natural smile, conversational energy.",
      text: `Ek chhota sa sawaal hai. Aap apne liye achhi cheezein chunne mein itna waqt kyun lagate hain? Chahe baat aapki lifestyle ki ho, aapke comfort ki, ya aapke rozmarra ke choices ki... aap behtar ke haqdar hain. Aur behtar chunne ke liye hamesha kisi khaas mauke ka intezaar karna zaroori nahi. Kabhi-kabhi ek chhota sa faisla bhi bahut kuch badal sakta hai. Toh sochiye mat itna. Apne liye kuch achha chuniye. Aaj se.`,
    },
  ],
} as const;

export type ScriptId = typeof SCRIPTS[keyof typeof SCRIPTS][number]["id"];

export interface ScriptChoice {
  mood: Mood;
  scriptId: ScriptId;
}

export function scriptsForMood(mood: Mood) {
  return SCRIPTS[mood] ?? [];
}

export function scriptTitleForId(scriptId: ScriptId): string {
  for (const list of Object.values(SCRIPTS) as readonly typeof SCRIPTS[keyof typeof SCRIPTS][]) {
    for (const script of list) {
      if (script.id === scriptId) return script.title;
    }
  }
  return scriptId;
}

export const HUMANIZED_MOODS: Record<Mood, string> = {
  happy: "Happy",
  sad: "Sad",
  bold: "Bold / Sensual",
  commercial: "Commercial",
};

export const MOOD_DESCRIPTIONS: Record<Mood, string> = {
  happy: "Warm, natural happiness and a relaxed smile.",
  sad: "Restrained sadness with emotional control.",
  bold: "Confident, playful presence with direct eye contact.",
  commercial: "Clear, polished presenter-style delivery.",
};
