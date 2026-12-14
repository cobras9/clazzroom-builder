import {test,expect} from '@playwright/test';
import {readFileSync,mkdirSync} from 'node:fs';
import {validateLesson} from '../../src/schema';

const lesson7=validateLesson(JSON.parse(readFileSync('content/lessons/lesson-07.json','utf8')));

const files='test-results';
test.beforeEach(async({page})=>{
  await page.addInitScript(()=>{Math.random=()=>0;});
  await page.clock.install();
});

test('mystery information gap, pausable timer, teacher stars and next patient',async({page})=>{
  await page.goto('#/lessons/lesson-07');
  const nav=page.getByRole('navigation',{name:'第 7 課目錄'});
  await nav.getByRole('link',{name:'🕵️ 誰是神秘病人？',exact:true}).click();
  const game=page.getByRole('article',{name:'神秘病人遊戲'});
  const generate=game.getByRole('button',{name:'🎲 產生神秘病人',exact:true});
  await generate.focus();await page.keyboard.press('Enter');
  const card=game.getByRole('region',{name:'病人資料',exact:true});
  await expect(card).toHaveCount(0);
  expect(await game.textContent()).not.toContain('小安');
  expect(await game.innerHTML()).not.toContain('昨天睡得很晚');
  await game.getByRole('button',{name:'顯示病人資料',exact:true}).click();
  await expect(card.getByRole('group',{name:'小安',exact:true})).toBeVisible();
  await expect(game.getByRole('button',{name:'老師確認：完成問診',exact:true})).toBeDisabled();
  await game.getByRole('button',{name:'隱藏病人資料',exact:true}).click();
  await expect(card).toHaveCount(0);
  expect(await game.innerHTML()).not.toContain('今天早上');
  for(const field of ['name','symptoms','started','clue'] as const) {
    await expect(game.getByRole('group',{name:lesson7.playGames!.patients[0][field].text,exact:true})).toHaveCount(0);
  }
  await game.getByRole('button',{name:'開始倒數',exact:true}).click();
  await page.clock.runFor(2000);
  await expect(game.getByRole('timer')).toHaveText('58 秒');
  await game.getByRole('button',{name:'暫停倒數',exact:true}).click();
  await page.clock.runFor(5000);
  await expect(game.getByRole('timer')).toHaveText('58 秒');
  await game.getByRole('button',{name:'開始倒數',exact:true}).click();
  await page.clock.runFor(58000);
  await expect(game.getByRole('timer')).toHaveText('0 秒');
  await expect(game.getByRole('status').filter({hasText:'時間到了'})).toBeVisible();
  await game.getByRole('button',{name:'重設倒數',exact:true}).click();
  await expect(game.getByRole('timer')).toHaveText('60 秒');
  for(const title of ['問診','傳話','推理']) {
    await game.getByRole('button',{name:`老師確認：完成${title}`,exact:true}).click();
  }
  await expect(game.getByRole('status')).toContainText('星星：1');
  await expect(game.getByRole('button',{name:'本輪已完成',exact:true})).toBeDisabled();
  await game.getByRole('button',{name:'🔄 下一位病人',exact:true}).click();
  await expect(game.getByRole('status')).toContainText('星星：1');
  await expect(card).toHaveCount(0);
  await game.getByRole('button',{name:'顯示病人資料',exact:true}).click();
  await expect(card.getByRole('group',{name:'小樂',exact:true})).toBeVisible();
  await expect(card.locator('.bopo')).not.toHaveCount(0);
  await game.getByRole('button',{name:'隱藏注音',exact:true}).click();
  await expect(game.locator('.bopo')).toHaveCount(0);
  await game.getByRole('button',{name:'顯示注音',exact:true}).click();
  const geometry=await card.locator('.glyph').evaluateAll(glyphs=>glyphs.map(glyph=>{
    const han=glyph.querySelector('.hanzi')!.getBoundingClientRect();
    const symbols=glyph.querySelector('.bopo-symbols')!.getBoundingClientRect();
    const dot=glyph.querySelector('.neutral')?.getBoundingClientRect();
    return {
      centred:Math.abs((han.top+han.bottom-symbols.top-symbols.bottom)/2),
      dotCentred:dot?Math.abs((dot.left+dot.right-symbols.left-symbols.right)/2):0,
      dotAbove:!dot||dot.bottom<symbols.top,
      inside:!dot||dot.top>=glyph.getBoundingClientRect().top
    };
  }));
  for(const item of geometry) {
    expect(item.centred).toBeLessThan(1);
    expect(item.dotCentred).toBeLessThan(1);
    expect(item.dotAbove).toBe(true);
    expect(item.inside).toBe(true);
  }
  await game.getByLabel('遊戲難度').selectOption('2');
  await expect(game.locator('.game-steps .sentence')).toHaveCount(0);
  await game.getByLabel('遊戲難度').selectOption('0');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
  mkdirSync(files,{recursive:true});
  await game.screenshot({path:`${files}/lesson-07-mystery-${test.info().project.name}.png`});
});

test('physical mission records three stations per patient and awards one team badge',async({page})=>{
  await page.goto('#/lessons/lesson-07?section=physical');
  const game=page.getByRole('article',{name:'醫院緊急任務遊戲'});
  await game.getByRole('button',{name:'🎲 產生任務',exact:true}).click();
  await expect(game.getByRole('group',{name:'三位病人進度'}).getByRole('button')).toHaveCount(3);
  await expect(game.getByRole('region',{name:'病人資料'}).getByRole('group',{name:'小安',exact:true})).toBeVisible();
  await game.getByRole('button',{name:'開始倒數',exact:true}).click();
  await page.clock.runFor(1000);
  await expect(game.getByRole('timer')).toHaveText('899 秒');
  await game.getByRole('button',{name:'暫停倒數',exact:true}).click();
  await page.clock.runFor(2000);
  await expect(game.getByRole('timer')).toHaveText('899 秒');
  await game.getByRole('button',{name:'重設倒數',exact:true}).click();
  await expect(game.getByRole('timer')).toHaveText('900 秒');
  for(let patient=0;patient<3;patient++) {
    for(let station=1;station<=3;station++) {
      const complete=game.getByRole('button',{name:`老師確認：完成第 ${station} 站`,exact:true});
      await complete.focus();await page.keyboard.press('Enter');
    }
    await expect(game.getByRole('button',{name:'這位病人三站已完成',exact:true})).toBeDisabled();
    if(patient<2) {
      await expect(game.getByRole('status')).not.toContainText('過關');
      await game.getByRole('button',{name:'下一位病人 →',exact:true}).click();
    }
  }
  await expect(game.getByRole('status')).toContainText('🏅 過關！小小醫院救援隊');
  await expect(game.getByRole('button',{name:'開始倒數',exact:true})).toBeDisabled();
  await game.getByRole('group',{name:'三位病人進度'}).getByRole('button').first().click();
  await expect(game.getByRole('button',{name:'這位病人三站已完成',exact:true})).toBeDisabled();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
  mkdirSync(files,{recursive:true});
  await game.screenshot({path:`${files}/lesson-07-physical-${test.info().project.name}.png`});
  await game.getByRole('button',{name:'🔄 產生下一組任務',exact:true}).click();
  await expect(game.getByRole('status')).toHaveText('已完成 0/9 個站點');
  await expect(game.getByRole('timer')).toHaveText('900 秒');
});

test('Studio preserves game data through editing, reload, import/export and shared preview',async({page})=>{
  await page.goto('#/studio');
  await page.getByLabel('匯入 JSON 為新草稿',{exact:true}).setInputFiles({
    name:'lesson-07.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(lesson7))
  });
  await page.getByLabel('課程標題',{exact:true}).fill('診所遊戲測試');
  await page.reload();
  await page.getByRole('combobox',{name:'預覽模式',exact:true}).selectOption('mystery');
  const preview=page.getByRole('region',{name:'Classroom 即時預覽'});
  await preview.getByRole('button',{name:'🎲 產生神秘病人',exact:true}).click();
  await expect(preview.getByRole('region',{name:'病人資料',exact:true})).toHaveCount(0);
  await page.getByRole('combobox',{name:'預覽模式',exact:true}).selectOption('physical');
  await expect(preview.getByRole('heading',{name:'🚑 醫院緊急任務',exact:true})).toBeVisible();
  const download=page.waitForEvent('download');
  await page.getByRole('button',{name:'下載 JSON',exact:true}).click();
  const path=await (await download).path();
  if(!path)throw new Error('Missing downloaded JSON');
  expect(JSON.parse(readFileSync(path,'utf8')).playGames).toEqual(lesson7.playGames);
  await page.getByRole('combobox',{name:'編輯課程',exact:true}).selectOption('source-1');
  await expect(page.getByRole('combobox',{name:'預覽模式',exact:true})).toHaveValue('reading');
  await expect(preview.locator('.reading')).toHaveCount(8);
  await expect(preview.getByRole('article',{name:'醫院緊急任務遊戲',exact:true})).toHaveCount(0);
});
