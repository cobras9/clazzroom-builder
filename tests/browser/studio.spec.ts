import {expect,test,type Page} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {validateLesson} from '../../src/schema';
import {STUDIO_STORAGE_KEY} from '../../src/studioState';

const lesson7=validateLesson(JSON.parse(readFileSync('content/lessons/lesson-07.json','utf8')));
const lesson8=validateLesson(JSON.parse(readFileSync('content/lessons/lesson-08.json','utf8')));
const lesson9=validateLesson(JSON.parse(readFileSync('content/lessons/lesson-09.json','utf8')));
const laterLessons=[10,11,12].map(number=>validateLesson(JSON.parse(readFileSync(`content/lessons/lesson-${number}.json`,'utf8'))));
const lessons=[lesson7,lesson8,lesson9,...laterLessons];
const nextNumber=Math.max(...lessons.map(lesson=>lesson.lesson))+1;
const nextId=`lesson-${String(nextNumber).padStart(2,'0')}`;
const followingId=`lesson-${String(nextNumber+1).padStart(2,'0')}`;

test('imports and exports Lesson 9 unchanged with three classes and readable preview',async({page})=>{
  await page.goto('#/studio');
  await page.getByLabel('匯入 JSON 為新草稿',{exact:true}).setInputFiles({
    name:'lesson-09.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(lesson9))
  });
  await expect(page.getByLabel('課程 ID',{exact:true})).toHaveValue('lesson-09');
  await expect(page.getByLabel('堂數',{exact:true})).toHaveValue('3');
  const preview=page.getByRole('region',{name:'Classroom 即時預覽'});
  for (const line of lesson9.lines) {
    await expect(preview.getByRole('group',{name:line.text,exact:true})).toBeVisible();
  }
  expect(await exportedLesson(page)).toEqual(lesson9);
  await page.reload();
  expect(await exportedLesson(page)).toEqual(lesson9);
  await page.goto('#/lessons/lesson-09');
  await page.getByRole('link',{name:'✏️ 編輯內容',exact:true}).click();
  await expect(page.getByLabel('課程 ID',{exact:true})).toHaveValue('lesson-09');
  await expect(page.getByRole('textbox',{name:'第 1 句課文',exact:true})).toHaveValue(lesson9.lines[0].text);
});

for (const lesson of [lesson7,lesson8,...laterLessons]) {
  test(`imports and exports ${lesson.id} unchanged for three classes`,async({page})=>{
    await page.goto('#/studio');
    await page.getByLabel('匯入 JSON 為新草稿',{exact:true}).setInputFiles({
      name:`${lesson.id}.json`,mimeType:'application/json',buffer:Buffer.from(JSON.stringify(lesson))
    });
    await expect(page.getByLabel('課程 ID',{exact:true})).toHaveValue(lesson.id);
    await expect(page.getByLabel('堂數',{exact:true})).toHaveValue('3');
    const preview=page.getByRole('region',{name:'Classroom 即時預覽'});
    for (const line of lesson.lines) {
      await expect(preview.getByRole('group',{name:line.text,exact:true})).toBeVisible();
    }
    expect(await exportedLesson(page)).toEqual(lesson);
  });
}

async function exportedLesson(page:Page) {
  const pending=page.waitForEvent('download');
  await page.getByRole('button',{name:'下載 JSON',exact:true}).click();
  const download=await pending;
  const path=await download.path();
  if(!path) throw new Error('No downloaded JSON file');
  const lesson=validateLesson(JSON.parse(readFileSync(path,'utf8')));
  expect(download.suggestedFilename()).toBe(`${lesson.id}.json`);
  return lesson;
}

test('edits metadata/dialogue/annotations, previews, reloads and exports without changing Classroom',async({page})=>{
  await page.goto('#/studio');
  await page.getByLabel('課程標題',{exact:true}).fill('第七課練習');
  await page.getByLabel('第 1 句說話者',{exact:true}).fill('老師甲');
  await page.getByRole('textbox',{name:'第 1 句課文',exact:true}).fill('你好。');
  await page.getByLabel('第 1 句第 1 字「你」注音',{exact:true}).fill('ㄋㄧˇ');
  await page.getByLabel('第 1 句第 2 字「好」注音',{exact:true}).fill('ㄏㄠˇ');
  const preview=page.getByRole('region',{name:'Classroom 即時預覽'});
  await expect(preview.getByRole('group',{name:'你好。',exact:true})).toBeVisible();
  await expect(preview.getByRole('heading',{name:'第七課練習',exact:true})).toBeVisible();
  await page.getByRole('combobox',{name:'內容狀態',exact:true}).selectOption('published');
  await page.getByLabel('第 1 句第 1 字「你」注音',{exact:true}).fill('ni3');
  await expect(preview.getByRole('alert')).toContainText('Invalid Zhuyin');
  await expect(preview.locator('.reading')).toHaveCount(0);
  await page.getByRole('button',{name:'下載 JSON',exact:true}).click();
  await expect(page.getByRole('alert').first()).toContainText('Invalid Zhuyin');
  await page.getByLabel('第 1 句第 1 字「你」注音',{exact:true}).fill('ㄋㄧˇ');
  await page.reload();
  await expect(page.getByLabel('課程標題',{exact:true})).toHaveValue('第七課練習');
  await expect(page.getByRole('textbox',{name:'第 1 句課文',exact:true})).toHaveValue('你好。');
  await expect(page.getByLabel('第 1 句第 1 字「你」注音',{exact:true})).toHaveValue('ㄋㄧˇ');
  const toggle=preview.getByRole('button',{name:'隱藏注音'});
  await toggle.focus();await page.keyboard.press('Enter');
  await expect(preview.locator('.bopo')).toHaveCount(0);
  await preview.getByRole('button',{name:'顯示注音'}).click();
  await page.getByRole('button',{name:'前往即時預覽',exact:true}).click();
  await expect(preview).toBeFocused();
  await preview.getByRole('button',{name:'返回編輯',exact:true}).click();
  await expect(page.getByRole('form',{name:'課程編輯表單'})).toBeFocused();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
  for(const name of ['新增課程','複製課程','下載 JSON']) {
    expect((await page.getByRole('button',{name,exact:true}).boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
  await page.screenshot({path:`test-results/studio-${test.info().project.name}.png`,fullPage:true});
  const exported=await exportedLesson(page);
  expect(exported.title).toBe('第七課練習');
  expect(exported.lines[0].text).toBe('你好。');
  expect(exported.lines[0].characters.map(character=>character.zhuyin)).toEqual(['ㄋㄧˇ','ㄏㄠˇ','']);
  await page.goto('#/lessons/lesson-07/reading');
  await expect(page.getByRole('heading',{level:1})).toContainText(lesson7.title);
  await expect(page.getByRole('group',{name:lesson7.lines[0].text,exact:true})).toBeVisible();
});

test('adds, edits, removes and reorders sentence patterns and game cards in live preview',async({page})=>{
  await page.goto('#/studio');
  await page.getByRole('button',{name:'新增句型',exact:true}).click();
  await page.getByLabel('句型 6',{exact:true}).fill('新句型');
  await page.getByRole('button',{name:'上移句型 6',exact:true}).click();
  await expect(page.getByLabel('句型 5',{exact:true})).toHaveValue('新句型');
  await page.getByRole('button',{name:'刪除句型 1',exact:true}).click();
  await expect(page.getByLabel('句型 1',{exact:true})).toHaveValue(lesson7.patterns[1]);
  const deck=page.locator('.studio-deck').filter({hasText:'symptoms'});
  await deck.locator('summary').click();
  await page.getByLabel('symptoms 卡片 1',{exact:true}).fill('新症狀');
  await page.getByRole('button',{name:'新增 symptoms 卡片',exact:true}).click();
  await page.getByLabel('symptoms 卡片 7',{exact:true}).fill('休息一下');
  await page.getByRole('button',{name:'上移symptoms 卡片 7',exact:true}).click();
  await expect(page.getByLabel('symptoms 卡片 6',{exact:true})).toHaveValue('休息一下');
  await page.getByRole('button',{name:'刪除symptoms 卡片 1',exact:true}).click();
  await page.getByLabel('新卡組名稱',{exact:true}).fill('自訂活動');
  await page.getByRole('button',{name:'新增卡組',exact:true}).click();
  const custom=page.locator('.studio-deck').filter({hasText:'自訂活動'});
  await custom.locator('summary').click();
  await page.getByLabel('自訂活動 卡片 1',{exact:true}).fill('打招呼');
  await page.getByRole('combobox',{name:'預覽模式',exact:true}).selectOption('lesson');
  const preview=page.getByRole('region',{name:'Classroom 即時預覽'});
  const card=preview.locator('.card').filter({has:page.getByRole('heading',{name:'自訂活動',exact:true})});
  await card.getByRole('button').click();
  await expect(card.locator('.big')).toHaveText('打招呼');
  await page.getByRole('button',{name:'刪除卡組 自訂活動',exact:true}).click();
  await expect(preview.getByRole('heading',{name:'自訂活動',exact:true})).toHaveCount(0);
  await page.reload();
  await expect(page.getByLabel('句型 4',{exact:true})).toHaveValue('新句型');
  const exported=await exportedLesson(page);
  expect(exported.activities.symptoms).toContain('休息一下');
  expect(exported.activities.symptoms).not.toContain('新症狀');
  expect(exported.activities).not.toHaveProperty('自訂活動');
});

test('creates/duplicates independent lessons and adds, reorders and deletes dialogue lines',async({page})=>{
  await page.goto('#/studio');
  await page.getByRole('button',{name:'複製課程',exact:true}).click();
  await expect(page.getByLabel('課程 ID',{exact:true})).toHaveValue(nextId);
  await page.getByLabel('課程標題',{exact:true}).fill('複製課程測試');
  await page.getByRole('button',{name:'新增對話',exact:true}).click();
  await page.locator('.studio-line').nth(8).locator('summary').click();
  await page.getByRole('textbox',{name:'第 9 句課文',exact:true}).fill('好。');
  await page.getByLabel('第 9 句第 1 字「好」注音',{exact:true}).fill('ㄏㄠˇ');
  await page.getByRole('button',{name:'上移第 9 句',exact:true}).click();
  await page.locator('.studio-line').nth(7).locator('summary').click();
  await expect(page.getByRole('textbox',{name:'第 8 句課文',exact:true})).toHaveValue('好。');
  await page.getByRole('button',{name:'刪除第 9 句',exact:true}).click();
  expect((await exportedLesson(page)).lines[7].text).toBe('好。');
  await page.getByRole('combobox',{name:'編輯課程',exact:true}).selectOption({label:`1. 第 7 課 · ${lesson7.title} · lesson-07`});
  await expect(page.getByRole('textbox',{name:'第 1 句課文',exact:true})).toHaveValue(lesson7.lines[0].text);
  await page.getByRole('button',{name:'新增課程',exact:true}).click();
  await expect(page.getByLabel('課程 ID',{exact:true})).toHaveValue(followingId);
  await page.getByRole('button',{name:'下載 JSON',exact:true}).click();
  await expect(page.getByRole('alert').first()).toContainText('lines.0.text');
  await page.getByLabel('課程標題',{exact:true}).fill('打招呼');
  await page.getByRole('textbox',{name:'第 1 句課文',exact:true}).fill('你。');
  await page.getByLabel('第 1 句第 1 字「你」注音',{exact:true}).fill('ㄋㄧˇ');
  await page.getByRole('combobox',{name:'內容狀態',exact:true}).selectOption('published');
  await page.reload();
  await expect(page.getByLabel('課程 ID',{exact:true})).toHaveValue(followingId);
  const exported=await exportedLesson(page);
  expect(exported.title).toBe('打招呼');
  expect(exported.lines).toHaveLength(1);
});

test('imports validated JSON and preserves unapplied/invalid advanced JSON across reload',async({page})=>{
  await page.goto('#/studio');
  const imported={...lesson8,id:'lesson-11',lesson:11,title:'匯入課程'};
  await page.getByLabel('匯入 JSON 為新草稿',{exact:true}).setInputFiles({
    name:'lesson-11.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(imported))
  });
  await expect(page.getByLabel('課程 ID',{exact:true})).toHaveValue('lesson-11');
  await page.locator('.studio-json summary').click();
  await page.getByLabel('Lesson JSON editor',{exact:true}).fill('{unfinished');
  await expect(page.getByLabel('課程標題',{exact:true})).toBeDisabled();
  await page.reload();
  await page.locator('.studio-json summary').click();
  await expect(page.getByLabel('Lesson JSON editor',{exact:true})).toHaveValue('{unfinished');
  await page.getByRole('button',{name:'套用 JSON',exact:true}).click();
  await expect(page.getByRole('alert').first()).toContainText('SyntaxError');
  await page.getByRole('button',{name:'驗證與預覽',exact:true}).click();
  await expect(page.getByRole('alert').first()).toContainText('SyntaxError');
  await page.getByRole('button',{name:'下載 JSON',exact:true}).click();
  await expect(page.getByRole('alert').first()).toContainText('SyntaxError');
  await page.getByRole('button',{name:'放棄 JSON 修改',exact:true}).click();
  await expect(page.getByLabel('課程標題',{exact:true})).toBeEnabled();
  await page.getByLabel('Lesson JSON editor',{exact:true}).fill(JSON.stringify({...imported,title:'JSON 修改'}));
  await page.getByRole('button',{name:'套用 JSON',exact:true}).click();
  await expect(page.getByLabel('課程標題',{exact:true})).toHaveValue('JSON 修改');
  expect((await exportedLesson(page)).title).toBe('JSON 修改');
  await page.getByLabel('匯入 JSON 為新草稿',{exact:true}).setInputFiles({
    name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{}')
  });

  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.getByRole('combobox',{name:'編輯課程',exact:true}).locator('option')).toHaveCount(lessons.length+1);
});

test('Classroom edit navigation selects its lesson once without overriding later saved selections',async({page})=>{
  await page.goto('#/lessons/lesson-08');
  await page.getByRole('link',{name:'✏️ 編輯內容',exact:true}).click();
  await expect(page.getByLabel('課程 ID',{exact:true})).toHaveValue('lesson-08');
  await page.getByRole('button',{name:'複製課程',exact:true}).click();
  await expect(page.getByLabel('課程 ID',{exact:true})).toHaveValue(nextId);
  await page.reload();
  await expect(page.getByLabel('課程 ID',{exact:true})).toHaveValue(nextId);
  await expect(page.getByRole('textbox',{name:'第 1 句課文',exact:true})).toHaveValue(lesson8.lines[0].text);
});

test('reports corrupt saved data without overwriting it until explicit recovery',async({page})=>{
  await page.addInitScript(key=>localStorage.setItem(key,'{broken'),STUDIO_STORAGE_KEY);
  await page.goto('#/studio');
  await expect(page.getByRole('alert')).toContainText('原有儲存資料未覆寫');
  await page.getByLabel('課程標題',{exact:true}).fill('恢復草稿');
  expect(await page.evaluate(key=>localStorage.getItem(key),STUDIO_STORAGE_KEY)).toBe('{broken');
  await page.getByRole('button',{name:'以目前草稿覆寫本機儲存',exact:true}).click();
  await expect(page.getByRole('alert')).toHaveCount(0);
  const saved=await page.evaluate(key=>localStorage.getItem(key),STUDIO_STORAGE_KEY);
  expect(JSON.parse(saved!).drafts[0].lesson.title).toBe('恢復草稿');
});

test('surfaces storage quota failures while keeping edits previewable and exportable',async({page})=>{
  await page.addInitScript(()=>{Storage.prototype.setItem=()=>{throw new Error('quota');};});
  await page.goto('#/studio');
  await expect(page.getByRole('alert')).toContainText('草稿未儲存');
  await page.getByLabel('課程標題',{exact:true}).fill('匯出備份');
  expect((await exportedLesson(page)).title).toBe('匯出備份');
  await expect(page.getByRole('alert')).toContainText('quota');
});
