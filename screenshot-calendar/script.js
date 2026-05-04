const apiKeyInput = document.getElementById('apiKey');
const fileInput = document.getElementById('fileInput');
const imagePreview = document.getElementById('imagePreview');
const loading = document.getElementById('loading');
const result = document.getElementById('result');

const resTitle = document.getElementById('resTitle');
const resStart = document.getElementById('resStart');
const resEnd = document.getElementById('resEnd');
const resLocation = document.getElementById('resLocation');
const resDescription = document.getElementById('resDescription');
const addBtn = document.getElementById('addBtn');

// APIキーの復元
apiKeyInput.value = localStorage.getItem('gemini_api_key') || '';
apiKeyInput.addEventListener('change', () => localStorage.setItem('gemini_api_key', apiKeyInput.value));

fileInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const apiKey = apiKeyInput.value.trim();
    if (!apiKey) return alert('APIキーを入力してください');

    // プレビュー表示
    const reader = new FileReader();
    reader.onload = async (e) => {
        const base64 = e.target.result;
        imagePreview.src = base64;
        imagePreview.style.display = 'block';
        
        await processImage(base64.split(',')[1], file.type, apiKey);
    };
    reader.readAsDataURL(file);
});

async function processImage(base64Data, mimeType, apiKey) {
    result.style.display = 'none';
    loading.style.display = 'block';

    try {
        // モデル名を修正（gemini-1.5-flash-latest を使用）
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=${apiKey}`;
        const currentYear = new Date().getFullYear();
        const prompt = `画像から情報を抽出し、以下のJSONのみ出力して。Markdown記法( \`\`\`json など )は不要。
{"title":"イベント名","start_date":"YYYY-MM-DD","start_time":"HH:MM","end_date":"YYYY-MM-DD","end_time":"HH:MM","location":"場所","description":"概要"}
※終了時間が不明な場合は開始の2時間後。年は${currentYear}年を基本とする。`;

        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{
                    parts: [
                        { text: prompt },
                        { inline_data: { mime_type: mimeType, data: base64Data } }
                    ]
                }]
            })
        });

        if (!response.ok) {
            const err = await response.json();
            throw new Error(err.error?.message || '通信エラー');
        }

        const data = await response.json();
        let text = data.candidates[0].content.parts[0].text.trim();
        text = text.replace(/^```json/, '').replace(/```$/, '').trim();
        
        const json = JSON.parse(text);

        resTitle.value = json.title || '';
        resStart.value = (json.start_date && json.start_time) ? `${json.start_date}T${json.start_time}` : '';
        resEnd.value = (json.end_date && json.end_time) ? `${json.end_date}T${json.end_time}` : '';
        resLocation.value = json.location || '';
        resDescription.value = json.description || '';

        result.style.display = 'block';

    } catch (e) {
        alert('エラー: ' + e.message);
    } finally {
        loading.style.display = 'none';
    }
}

addBtn.addEventListener('click', () => {
    if (!resTitle.value || !resStart.value) return alert('タイトルと開始日時は必須です');

    const start = new Date(resStart.value);
    const end = resEnd.value ? new Date(resEnd.value) : new Date(start.getTime() + 7200000); // 未指定なら2時間後

    // Googleカレンダー用のフォーマット (YYYYMMDDTHHmmss) 日本時間
    const fmt = (d) => d.getFullYear() +
        String(d.getMonth() + 1).padStart(2, '0') +
        String(d.getDate()).padStart(2, '0') + 'T' +
        String(d.getHours()).padStart(2, '0') +
        String(d.getMinutes()).padStart(2, '0') +
        String(d.getSeconds()).padStart(2, '0');

    const url = new URL('https://calendar.google.com/calendar/render');
    url.searchParams.append('action', 'TEMPLATE');
    url.searchParams.append('text', resTitle.value);
    url.searchParams.append('dates', `${fmt(start)}/${fmt(end)}`);
    if (resLocation.value) url.searchParams.append('location', resLocation.value);
    if (resDescription.value) url.searchParams.append('details', resDescription.value);

    window.open(url.toString(), '_blank');
});
