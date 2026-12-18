// 學生操作流程與範本（只讀；範本內容來自示範資料，不會覆蓋學生的資料）
import { esc } from './ui.js';
import { MODULES, LESSON, ELEMENTS } from './lesson-data.js';
import { demoState } from './demo.js';
import * as T from './text.js';

const D = demoState();
const nl = (s) => esc(s).replace(/\n/g, '<br>');

export const FLOW = {
  m1: {
    steps: ['先填學生基本資料：班級、座號、姓名（會印在 A4 成果頁首）。', '從課本第四單元〈臺灣美術．海闊天空〉（P.82–105）選一件你喜歡或有感受的作品。', '按「選擇圖片」，上傳清晰的作品圖片或自己拍的課本照片。', '填寫藝術家、作品名稱等資料；不確定的寫「待查證」。', '點選「選擇這幅作品的原因」，再用一句話補充。'],
    done: '上傳圖片，並填好藝術家或作品名稱。',
    tip: '圖片上傳一次就好，之後每一步都會在左側（手機在上方）顯示。',
    example: () => `${T.artLine(D)}\n選擇原因：${D.basic.reasons.join('、')}\n${D.basic.reasonText}`,
  },
  m2: {
    steps: ['選擇支援方式：A 自己寫、B 詞彙引導、C AI 輔助（隨時可換）。', '六項元素都看一遍，挑 2～3 項最有感受的深入描述。', '打開元素卡，點選你在畫中「看得到」的詞彙；沒有適合的就用「其他／自行填寫」。', '寫下觀察證據：在畫面哪裡看到？', '看「即時整理的文字」，需要時改成自己的語氣。'],
    done: '至少兩項元素有選擇或文字。',
    tip: '描述寫「看得到的事實」；感受詞先記下，到詮釋再整合。',
    example: () => ELEMENTS.filter((e) => ['color', 'comp'].includes(e.id)).map((e) => `【${e.name}】${T.elementText(D, e)}`).join('\n'),
  },
  m3: {
    steps: ['讀十項形式原則的定義與示意圖。', '找出你在畫中真的看得到的原則，按「我在畫中看到這項原則」。', '填寫 A 位置、B 構成元素、C 視覺效果、D 感受。', '看到「✓ 已有具體畫面證據」就完成一項；建議做 2～3 項。'],
    done: '至少一項原則有「位置＋構成元素」的畫面證據。',
    tip: '不需要勾選全部十項，重點是指得出畫面證據。',
    example: () => T.analyzeText(D),
  },
  m4: {
    steps: ['推測藝術家可能想表達什麼，並指出讓你這樣想的畫面細節。', '點選作品主題與情緒。', '寫下它讓你想起的生活經驗、走進畫裡會聽到的聲音。', '用一句話說出你的感受（這句話會帶進你的歌）。', '有查到藝術家背景時，填在「創作背景」並寫出資料來源。'],
    done: '寫好「一句話」，並選了主題或情緒。',
    tip: '個人推測請用「可能」「我覺得」，不要寫成藝術家確定的意圖。',
    example: () => T.interpretText(D),
  },
  m5: {
    steps: ['選擇整體看法（不一定要喜歡，但要有理由）。', '寫出最欣賞的部分與至少一個具體理由。', '到下方「AI 協助檢視」：選模式 → 一鍵複製提示詞 → 貼到學校核可的 AI。', '把 AI 建議貼在②，自己修正後寫在③（原始答案會保留）。', '寫下這次學會的 1～2 個新藝術詞彙。'],
    done: '寫好喜歡或不喜歡的具體理由。',
    tip: '貼給 AI 前，不要放姓名、班級或照片。',
    example: () => `${T.judgeText(D)}\n\n③ 我修正後：${D.review.revised}\n新詞彙：${D.review.newWords}`,
  },
  m6: {
    steps: ['按「從鑑賞內容帶入素材」，增刪成你想寫進歌裡的內容。', '寫下「我希望這首歌表達什麼」。', '點選音樂類型、情緒、速度、樂器、人聲、音色（中英對照）。', '勾選或改寫「視覺→音樂」的轉譯想法。', '一鍵複製歌詞提示詞 → 貼到 ChatGPT 或 Gemini → 把歌詞貼回並自己修改。', '產生並複製 Style → 開啟 Suno 生成歌曲 → 選一個版本。', '貼上歌曲分享網址，確認 QR Code 出現，並用別的裝置測試能播放。'],
    done: '填好歌名，並有歌詞或 Style。',
    tip: '不能使用 Suno 的同學，完成歌詞、風格設計與「我想像這首歌聽起來」即可。',
    example: () => `歌名：《${D.song.title}》\n我希望表達：${D.song.intent}\nStyle：${D.song.style}\n歌詞片段：\n${D.song.lyrics.split('\n').slice(0, 7).join('\n')}`,
  },
  m7: {
    steps: ['先回答五個創作前問題（保留什麼、歌的畫面、色調、感受、形式原則）。', '在 12×12 cm 畫紙上手繪，不需要臨摹原畫。', '從正上方拍照，光線均勻、不要拍到臉；按「選擇照片」上傳。', '用旋轉、縮放、位置調整把畫作框好，按「套用校正」（原始照片會保留）。', '手繪作品會滿版成為封面；選擇歌名與署名要放的位置（或不加文字），再調整字體、大小、顏色。', '按「下載高解析 PNG」，再寫設計省思。'],
    done: '上傳手繪作品照片，並填好歌名。',
    tip: 'AI 只能給封面排版建議，不可以改畫或重畫你的作品。',
    example: () => `創作前：想保留「${D.drawing.prep.keep}」，色調「${D.drawing.prep.tone}」。\n畫作理念：${D.drawing.concept}\n封面設計：${D.cover.why}${D.cover.echo}`,
  },
  m8: {
    steps: ['回答五題學習省思（可先點詞彙，再補一句）。', '填寫 AI 使用紀錄：用了什麼工具、協助什麼、你改了什麼。', '填寫「課程學習成果檔案」：可先按「用我前面寫的內容帶入草稿」，再改成自己的話，並選 4 張佐證照片。', '到本頁最下方按「下載課程學習成果檔案 PDF」（完整版，學校格式）和「下載 A4 平面展示版 PDF」。', '把 Suno 歌曲的分享連結貼到「歌曲 QR Code」。', '按 H 複製 Padlet 繳交內容，自己貼到 Padlet；或上傳 PDF 到 Google Classroom。', '下課前按 G 下載 JSON 備份。'],
    done: '至少三題省思有內容。',
    tip: '課程學習成果檔案一定印出班級、座號、姓名；A4 展示版要公開展示時，才勾選「只顯示署名」。',
    example: () => `1. ${T.reflectAnswer(D, 'r1')}\n3. ${T.reflectAnswer(D, 'r3')}\nAI 使用：${D.reflect.ai.map((x) => `${x.tool}（${x.help}；我：${x.mine}）`).join('；')}`,
  },
};

export function sectionHTML(id, { link = true } = {}) {
  const m = MODULES.find((x) => x.id === id); const f = FLOW[id];
  let ex = ''; try { ex = f.example(); } catch { ex = ''; }
  return `<section class="gsec" id="g-${id}">
    <header><span class="gno">${m.no}</span><div><h2>${m.name}</h2><p class="hint">${m.time}｜${m.q}</p><p class="grefs">${(m.refs || []).map((k) => LESSON.refs[k]).filter(Boolean).map((r) => `課本 ${esc(r.page)} ${esc(r.label)}`).join('　')}</p></div>${link ? `<a class="btn small primary" href="#${id}">前往這一步 →</a>` : ''}</header>
    <div class="gcols">
      <div><h3>操作步驟</h3><ol class="gsteps">${f.steps.map((s) => `<li>${s}</li>`).join('')}</ol>
        <p class="gdone"><b>完成標準</b>${f.done}</p><p class="note">${f.tip}</p></div>
      <div class="gex"><h3>範本 <small>以林玉山〈蓮池〉為例的示範作法，請用自己的觀察與感受作答</small></h3><div class="gex-body">${nl(ex)}</div>${id === 'm1' || id === 'm7' ? `<img data-guideimg="${id === 'm1' ? 'artwork' : 'drawingOriginal'}" alt="${id === 'm1' ? '林玉山〈蓮池〉作品資料卡' : '示範學生的手繪照片'}">` : ''}</div>
    </div>
  </section>`;
}

export function guidePage() {
  return `<header class="mhead"><p class="mno">操作流程與範本</p><h1>八個步驟，一次看懂</h1><p class="mq">每一步都有「怎麼做」和「範本」。範本以<b>林玉山〈蓮池〉</b>為例，只供參考，不會改到你的資料。</p><p class="hint">〈蓮池〉：1930，膠彩、絹，146.4 × 215.2 cm，國立臺灣美術館典藏；1930 年獲第四回臺展特選，2015 年指定為國寶。作品圖片請對照課本或國立臺灣美術館網站，網站不收錄圖片。</p>
    <div class="row"><a class="btn primary" href="https://ntmofa-collections.ntmofa.gov.tw/GalData.aspx?RNO=M8MAMBM8MAMAMKMY" target="_blank" rel="noopener">到國美館典藏網看〈蓮池〉原作 ↗</a><button type="button" class="btn ghost" data-act="printGuide">列印／另存講義 PDF</button></div></header>
  <ol class="gflow">${MODULES.map((m) => `<li><button type="button" data-act="gscroll" data-id="g-${m.id}"><span>${m.no}</span><b>${m.short}</b><small>${m.time.replace(/^第.節・?/, '') || ''}</small></button></li>`).join('')}</ol>
  <div class="gfirst card notice"><h3>開始之前</h3><ul class="plain">
    <li>整堂課使用<b>同一台平板、同一個瀏覽器</b>，資料會自動儲存在這台裝置。</li>
    <li>任何一步都可以先跳過，之後再回來修改。</li>
    <li>每一步上方都有「看這一步的做法與範本」按鈕。</li>
    <li>使用 AI 時：自己看作品、自己選詞彙，AI 只幫忙整理；不要貼上姓名或照片。</li>
    <li>下課前到 08 下載 <b>JSON 備份</b>。</li></ul></div>
  ${MODULES.map((m) => sectionHTML(m.id)).join('')}`;
}

export function guidePrintHTML() {
  return `<section class="flow guideprint"><header class="ph"><div><p class="kicker">${esc(LESSON.school)}｜${esc(LESSON.course)}｜${esc(LESSON.unit)}</p><h1>${esc(LESSON.title)}｜學生操作流程與範本</h1></div></header>
  <p class="small">範本作品：林玉山〈蓮池〉，1930，膠彩、絹，146.4 × 215.2 cm，國立臺灣美術館典藏（<a href="https://ntmofa-collections.ntmofa.gov.tw/GalData.aspx?RNO=M8MAMBM8MAMAMKMY" target="_blank" rel="noopener">到國美館典藏網看原作 ↗</a>）。示範學生的觀察、歌曲與手繪為範本撰寫，僅供參考。</p>
  <p class="small">教材來源：${esc(LESSON.textbook)}　${LESSON.sources.map((x) => `${esc(x.unit)}（${esc(x.page)}，${esc(x.role)}）`).join('；')}</p>
  ${MODULES.map((m) => sectionHTML(m.id, { link: false })).join('')}</section>`;
}
