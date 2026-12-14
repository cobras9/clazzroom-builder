import {expect,test} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {validateLesson} from '../../src/schema';

const lessons=[9,10,11,12].map(n=>validateLesson(JSON.parse(readFileSync(`content/lessons/lesson-${String(n).padStart(2,'0')}.json`,'utf8'))));
test.beforeEach(async({page})=>{
  await page.addInitScript(()=>{Math.random=()=>0;});
  await page.clock.install();
});
for(const lesson of lessons) {
  for(const mode of [...lesson.playGames!.modes!,...(lesson.boardGame?['board'] as const:[])]) {
    test(`${lesson.id} ${mode} teacher-confirmed annotated game`,async({page},info)=>{
      await page.goto(`#/lessons/${lesson.id}`);
      const title=mode==='board'?lesson.boardGame!.title!.text:lesson.playGames!.presentation!.titles[mode].text;
      await page.getByRole('navigation',{name:`第 ${lesson.lesson} 課目錄`}).getByRole('link',{name:title,exact:true}).click();
      const game=page.getByRole('article',{name:title,exact:true});
      await expect(game).toBeVisible();
      const titleText=game.locator('h2 .glyph');
      expect(await titleText.count()).toBeGreaterThan(0);
      await expect(game.locator('h2 .bopo')).toHaveCount(await titleText.count());
      if(mode==='board') {
        await game.getByRole('button',{name:'開始棋盤遊戲',exact:true}).click();
        await game.getByRole('button',{name:'🎲 擲骰',exact:true}).focus();
        await page.keyboard.press('Enter');
        const task=game.getByRole('region',{name:'本回合任務'});
        await expect(task).toBeFocused();
        const scores=game.getByRole('list',{name:'隊伍分數'}).locator(':scope > li');
        await expect(scores.first()).toContainText('⭐ 0 · 📍 1');
        await task.getByRole('button',{name:'再試一次（留在原地）',exact:true}).click();
        await expect(scores.first()).toContainText('⭐ 0 · 📍 1');
        await game.getByLabel('遊戲難度').selectOption('2');
        await game.getByRole('button',{name:'🎲 擲骰',exact:true}).click();
        await task.getByText('老師示例／需要時看提示',{exact:true}).click();
        await expect(task.getByRole('group',{name:lesson.boardGame!.tasks[1].examples[2].text,exact:true})).toBeVisible();
        await game.screenshot({path:`test-results/${lesson.id}-games-${info.project.name}.png`});
        await task.getByRole('button',{name:'老師確認：完成',exact:true}).click();
        await expect(scores.nth(1)).toContainText('⭐ 1 · 📍 2');
        await game.getByRole('button',{name:'重設遊戲',exact:true}).click();
        await expect(scores.nth(1)).toContainText('⭐ 0 · 📍 1');
      } else if(mode==='mystery') {
        await game.getByRole('button',{name:'🎲 產生神秘卡',exact:true}).click();
        const card=game.getByRole('region',{name:'任務資料',exact:true});
        await expect(card).toHaveCount(0);
        expect(await game.innerHTML()).not.toContain(lesson.playGames!.patients[0].name.text);
        await game.getByRole('button',{name:'顯示任務資料',exact:true}).click();
        await expect(card.getByRole('group',{name:lesson.playGames!.patients[0].clue.text,exact:true})).toBeVisible();
        await expect(game.getByRole('button',{name:`老師確認：完成${lesson.playGames!.mystery.stages[0].title}`,exact:true})).toBeDisabled();
        await game.screenshot({path:`test-results/${lesson.id}-games-${info.project.name}.png`});
        await game.getByRole('button',{name:'隱藏任務資料',exact:true}).click();
        await expect(card).toHaveCount(0);
        await game.getByRole('button',{name:'開始倒數',exact:true}).click();
        await page.clock.runFor(2000);
        await game.getByRole('button',{name:'暫停倒數',exact:true}).click();
        await expect(game.getByRole('timer')).toHaveAccessibleName('剩餘 58 秒');
        await game.getByRole('button',{name:'重設倒數',exact:true}).click();
        for(const step of lesson.playGames!.mystery.stages)await game.getByRole('button',{name:`老師確認：完成${step.title}`,exact:true}).click();
        await expect(game.getByRole('status')).toContainText('⭐ 1');
        await game.getByRole('button',{name:'🔄 下一張卡',exact:true}).click();
        await expect(card).toHaveCount(0);
        await game.getByRole('button',{name:'顯示任務資料',exact:true}).click();
        await expect(card.getByRole('group',{name:lesson.playGames!.patients[1].name.text,exact:true})).toBeVisible();
      } else {
        await game.getByRole('button',{name:'🎲 產生任務',exact:true}).click();
        await expect(game.getByRole('region',{name:'任務資料'})).toBeVisible();
        await game.getByRole('button',{name:'開始倒數',exact:true}).click();
        await page.clock.runFor(1000);
        await game.getByRole('button',{name:'暫停倒數',exact:true}).click();
        await expect(game.getByRole('timer')).toHaveAccessibleName('剩餘 179 秒');
        await game.getByRole('button',{name:'重設倒數',exact:true}).click();
        await game.screenshot({path:`test-results/${lesson.id}-physical-${info.project.name}.png`});
        for(let i=0;i<3;i++){
          for(let s=1;s<=3;s++)await game.getByRole('button',{name:`老師確認：完成第 ${s} 站`,exact:true}).click();
          await game.getByRole('button',{name:'下一張卡 →',exact:true}).click();
        }
        await expect(game.getByRole('status')).toContainText('🏅 9/9');
        await expect(game.getByRole('group',{name:lesson.playGames!.presentation!.complete.text,exact:true})).toBeVisible();
        await game.getByRole('button',{name:'🔄 產生下一組任務',exact:true}).click();
        await expect(game.getByRole('status')).toContainText('🏅 0/9');
      }
      const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth);
      expect(overflow).toBe(false);
      await game.getByRole('button',{name:'隱藏注音',exact:true}).click();
      await expect(game.locator('.bopo')).toHaveCount(0);
    });
  }
  test(`${lesson.id} preserves both games in Studio and shows only enabled modes`,async({page})=>{
    await page.goto('#/studio');
    await page.getByLabel('匯入 JSON 為新草稿',{exact:true}).setInputFiles({
      name:`${lesson.id}.json`,mimeType:'application/json',buffer:Buffer.from(JSON.stringify(lesson))
    });
    await expect(page.getByLabel('課程標題',{exact:true})).toHaveValue(lesson.title);
    await page.reload();
    const mode=lesson.playGames!.modes![0];
    await page.getByRole('combobox',{name:'預覽模式',exact:true}).selectOption(mode);
    await expect(page.getByRole('region',{name:'Classroom 即時預覽'}).getByRole('article',{name:lesson.playGames!.presentation!.titles[mode].text,exact:true})).toBeVisible();
    const d=page.waitForEvent('download');
    await page.getByRole('button',{name:'下載 JSON',exact:true}).click();
    const path=await(await d).path();
    if(!path)throw Error('No exported JSON');
    expect(JSON.parse(readFileSync(path,'utf8'))).toEqual(lesson);
    await page.goto(`#/lessons/${lesson.id}`);
    const nav=page.getByRole('navigation',{name:`第 ${lesson.lesson} 課目錄`});
    for(const missing of ['mystery','physical'] as const){
      if(!lesson.playGames!.modes!.includes(missing))await expect(nav.getByRole('link',{name:lesson.playGames!.presentation!.titles[missing].text,exact:true})).toHaveCount(0);
    }
  });
}
