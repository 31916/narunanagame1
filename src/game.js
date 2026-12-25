// Game rules are independent of the renderer and browser. Times are seconds.
export const STAGES = [
 {name:'エントランス',en:'01 / OCEAN GATE',goal:'入館・記念撮影',length:19,chat:['わあ、今日ずっと楽しみにしてた！','俺も。まず写真撮ろうか。'],specials:['photo','alarm']},
 {name:'大水槽',en:'02 / BLUE WORLD',goal:'大きな魚を眺める',length:23,chat:['すごい、魚がいっぱい！','ナナ、あの魚見て。'],specials:['tank','spray']},
 {name:'クラゲギャラリー',en:'03 / MOON JELLY',goal:'幻想的な水槽を鑑賞',length:21,chat:['ずっと見ていられるね。','きれいだね。写真撮ってあげる。'],specials:['blackout','alarm']},
 {name:'エレベーター',en:'04 / DEEP LIFT',goal:'上のフロアへ',length:17,chat:['次はイルカショーだね！','いい席取れるといいね。'],specials:['spray','blackout']},
 {name:'イルカショー',en:'05 / OCEAN THEATRE',goal:'着席してショーを楽しむ',length:24,chat:['イルカかわいい！','ほら、ジャンプするよ！'],specials:['show','alarm']},
 {name:'アクアカフェ',en:'06 / AQUA CAFE',goal:'ランチと休憩',length:23,chat:['お腹すいた〜！','ゆっくり食べよう。'],specials:['food','belly']},
 {name:'サメのトンネル',en:'07 / SHARK PASSAGE',goal:'頭上を泳ぐサメを見る',length:22,chat:['サメ、大きい！','大丈夫、ここは安全だよ。'],specials:['shark','tank']},
 {name:'お土産ショップ',en:'08 / OCEAN MARKET',goal:'ガチャとお土産選び',length:22,chat:['このぬいぐるみかわいい！','どれが欲しい？ おそろいにしよ。'],specials:['gacha','spray']}
];
const act=(label,loss,stress,cost,cd,nana,naru,recover,fx,pose='comfort')=>({label,loss,stress,cost,cd,nana,naru,recover,fx,pose});
export const ACTIONS={
 fish:act('魚投げ',15,12,900,2.5,'わっ！ 魚のおもちゃ！？','大丈夫？ 俺がいるから。',9,'fish'),
 water:act('水かけ',20,17,1800,3,'冷たい！ 服が濡れた！','俺の上着着なよ。濡れてても可愛いよ。',16,'water','jacket'),
 shout:act('大声',7,8,0,2.6,'びっくりした！','気にしなくていいよ。',3,'shout'),
 fart:act('おなら',10,13,0,3.5,'うわ、なんか臭い！','こっちの空気はきれいだよ。',5,'smell'),
 insult:act('ツッコミ',9,11,0,4.4,'もう、うるさいなあ。','俺はナナのこと好きだけどね。',9,'shout'),
 photo:act('記念写真ハプニング',17,13,1500,10,'写真、変な顔になった！','もう一枚撮ろう。可愛く撮るよ。',9,'photo'),
 tank:act('水槽びっくり演出',32,27,250000,10,'うそ、水槽が！？','大丈夫。離れて見よう。',12,'tank'),
 spray:act('うんこスプレー',24,26,3000,12,'くさっ！','外の空気を吸おう。',10,'smell'),
 blackout:act('停電コント',26,22,80000,10,'えっ、真っ暗！','手をつないでいよう。',12,'dark','hand'),
 alarm:act('スプリンクラー演出',29,24,12000,10,'雨みたい！ びしょ濡れ！','俺の上着、貸すよ。',14,'rain','jacket'),
 show:act('イルカショー中断',32,26,120000,10,'えー、ショー終わっちゃった！','次の楽しみを探そう。',13,'show'),
 food:act('食事の魚おもちゃ騒動',24,20,2500,10,'えっ、お皿におもちゃ！？','別の料理頼もうか。',12,'food'),
 belly:act('謎の腹痛イベント',26,24,500,10,'お腹が痛い…少し休みたい。','荷物持つよ。ゆっくり休んで。',12,'belly'),
 shark:act('サメのパニック演出',34,28,45000,10,'きゃっ、サメが近い！','大丈夫、ここなら安全だよ。',14,'shark'),
 gacha:act('ガチャ大ハズレ',23,19,1500,10,'またハズレだ…','欲しい景品、俺からプレゼント。',15,'gacha','gift')
};
export const TOTAL=STAGES.reduce((n,s)=>n+s.length,0);
export const clamp=(v,min=0,max=100)=>Math.max(min,Math.min(max,v));
const FREE=new Set(['shout','fart','insult']);
export class Game {
 constructor({difficulty='normal',random=Math.random,emit=()=>{}}={}){this.random=random;this.emit=emit;this.difficulty=difficulty;this.t=0;this.stage=0;this.stageTime=0;this.fun=85;this.stress=10;this.alert=0;this.stock=[0,0];this.caught=0;this.success=0;this.blocked=0;this.recovered=0;this.damage=0;this.cd={};this.locks={};this.used=new Set();this.pending=[];this.flowers=2;this.lastFlower=-50;this.watchAt=4;this.watchUntil=-1;this.nextChat=1.1;this.chatPart=0;this.global=0;this.ended=false;this.stageEffects={};}
 get watch(){return this.t>=this.watchAt&&this.t<this.watchUntil;}
 get warning(){return !this.watch&&this.t>=this.watchAt-.8&&this.t<this.watchAt;}
 get current(){return STAGES[this.stage];}
 get specialKeys(){return this.current.specials;}
 get rank(){if(!this.won)return 'F';let v=Math.round(this.fun);return v<=5?'SSS':v<=15?'SS':v<=30?'S':v<=45?'A':v<=60?'B':v<=80?'C':'D';}
 say(who,line){this.emit('say',{who,line});}
 collect(type){if(this.ended||![0,1].includes(type))return;this.stock[type]+=type?2:3;this.emit('pickup',{type});}
 resolve(id){return id==='special0'?this.specialKeys[0]:id==='special1'?this.specialKeys[1]:id;}
 available(id){const k=this.resolve(id);if(!ACTIONS[k])return {ok:false,text:'使用不可'};let n=Math.max(this.cd[k]||0,this.locks[k]||0)-this.t;if(this.locks[k]>this.t)return {ok:false,text:`禁止 ${Math.ceil(this.locks[k]-this.t)}秒`};if(n>0)return {ok:false,text:`${Math.ceil(n)}秒`};if(k==='fish'&&!this.stock[0]||k==='water'&&!this.stock[1])return {ok:false,text:'在庫なし'};if(this.specialKeys.includes(k)&&this.used.has(k))return {ok:false,text:'使用済み'};return {ok:!this.ended,text:k==='fish'?`${this.stock[0]} 個`:k==='water'?`${this.stock[1]} 回`:'使用可能'};}
 attack(id){if(this.ended||this.t<this.global)return false;const k=this.resolve(id),a=ACTIONS[k];if(!a||!this.available(k).ok)return false;if(!FREE.has(k)&&k!=='fish'&&k!=='water'&&!this.specialKeys.includes(k))return false;this.global=this.t+.5;this.cd[k]=this.t+a.cd;if(this.watch){this.caught++;this.blocked++;this.alert=clamp(this.alert+22);if(!FREE.has(k))this.locks[k]=this.t+30;this.emit('block',{key:k,locked:!FREE.has(k)});this.say('なる','ちょっと、何してるの？');if(this.caught>=5)this.finish(false);return false;}if(k==='fish')this.stock[0]--;if(k==='water')this.stock[1]--;if(this.specialKeys.includes(k))this.used.add(k);this.success++;this.fun=clamp(this.fun-a.loss);this.stress=clamp(this.stress+a.stress);this.damage+=a.cost;this.alert=clamp(this.alert+(FREE.has(k)?5:10));this.stageEffects[a.fx]=this.stageTime;this.emit('attack',{key:k,...a});this.say('ナナ',a.nana);this.pending.push({due:Math.max(this.t+1.4,(this.pending.at(-1)?.due||0)+1.1),a});this.nextChat=this.t+6;return true;}
 recover(p,quiet=false){const a=p.a;let flower=this.fun<36&&this.flowers>0&&this.t-this.lastFlower>22;let amount=(flower?22:a.recover)*(this.stress>=75?.70:this.stress>=50?.85:1)*(this.difficulty==='hard'?1.15:this.difficulty==='easy'?.85:1);this.fun=clamp(this.fun+amount);this.stress=clamp(this.stress-5);this.recovered++;if(flower){this.flowers--;this.lastFlower=this.t;}if(!quiet){this.emit('recover',{pose:flower?'flower':a.pose,amount});this.say('なる',flower?'ナナ、これ。いつもありがとう。':a.naru);this.nextChat=this.t+3;this.chatPart=2;}}
 tick(dt){if(this.ended)return;this.t+=dt;this.stageTime+=dt;this.alert=clamp(this.alert-dt*.8);this.fun=clamp(this.fun+dt*.18);this.stress=clamp(this.stress-dt*.12);if(this.t>=this.watchAt&&this.watchUntil<this.watchAt){this.watchUntil=this.t+(this.difficulty==='hard'?2.1:1.65);this.emit('watch',{});}if(this.watchUntil>=this.watchAt&&this.t>=this.watchUntil){this.watchAt=this.t+Math.max(2.3,5.2-this.alert*.026+(this.difficulty==='easy'?1.4:this.difficulty==='hard'?-1:0))+this.random()*1.6;this.watchUntil=-1;}if(this.pending.length&&this.pending[0].due<=this.t)this.recover(this.pending.shift());if(this.stageTime>=this.current.length){if(this.stage===STAGES.length-1){this.finish(this.success>0);return;}this.stageTime-=this.current.length;this.stage++;this.used.clear();this.stageEffects={};this.chatPart=0;this.nextChat=this.t+.9;this.emit('stage',{stage:this.stage});}if(this.t>=this.nextChat&&!this.pending.length&&!this.watch){if(this.chatPart===2){this.say('ナナ','ありがとう、なる。');this.chatPart=0;this.nextChat=this.t+7;}else{this.say(this.chatPart?'なる':'ナナ',this.current.chat[this.chatPart]);this.chatPart=1-this.chatPart;this.nextChat=this.t+(this.chatPart?2.5:8);}}}
 finish(win){if(this.ended)return;for(const p of this.pending)this.recover(p,true);this.pending=[];this.ended=true;this.won=win;this.emit('end',{win});}
}
