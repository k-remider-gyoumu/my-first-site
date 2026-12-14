// quiz.html の問題一覧に書き間違いがないかを検査する。
// 使い方: node scripts/check-quiz.js quiz.html
// 問題が見つかると終了コード1で終わり、GitHub Actionsでは「失敗」になる。

const fs = require("fs");

const file = process.argv[2] || "quiz.html";
const errors = [];

function readList(html, name) {
  const match = html.match(new RegExp(`const ${name} = (\\[[\\s\\S]*?\\]);\\r?\\n`));
  if (!match) throw new Error(`${name} の一覧が見つかりません`);
  return new Function(`return ${match[1]};`)();
}

function check(questions, categories) {
  const seen = new Set();

  questions.forEach((item, index) => {
    const label = `${index + 1}問目(id: ${item.id || "なし"})`;
    const choices = Array.isArray(item.a) ? item.a : [];

    if (!item.id) errors.push(`${label}: id がありません`);
    if (item.id && seen.has(item.id)) errors.push(`${label}: id が他の問題と重複しています`);
    seen.add(item.id);

    if (!categories.includes(item.c)) errors.push(`${label}: 分野「${item.c}」は使えません`);
    if (!item.q) errors.push(`${label}: 問題文がありません`);
    if (!item.e) errors.push(`${label}: 解説がありません`);
    if (choices.length < 2) errors.push(`${label}: 選択肢が2つ以上必要です`);
    if (new Set(choices).size !== choices.length) errors.push(`${label}: 同じ選択肢があります`);

    for (const text of [item.q, item.e, ...choices]) {
      if (text && text.split("`").length % 2 === 0) errors.push(`${label}: \` の数が合いません`);
    }
  });
}

try {
  const html = fs.readFileSync(file, "utf8");
  const questions = readList(html, "QUESTIONS");
  check(questions, readList(html, "CATEGORIES"));
  if (!errors.length) console.log(`OK: ${questions.length}問を検査し、問題はありませんでした`);
} catch (error) {
  errors.push(`${file} を読み取れません: ${error.message}`);
}

for (const message of errors) console.log(`::error file=${file}::${message}`);
process.exitCode = errors.length ? 1 : 0;
