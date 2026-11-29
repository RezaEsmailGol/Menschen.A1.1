import React,{useMemo} from 'react';
import {Clock3,Headphones,Sun,Moon} from 'lucide-react';
import {clockAnswer} from './intensivePracticeEngine.js';
import './clockSkyScene.css';

const fa=value=>Number(value).toLocaleString('fa-IR');
const pad=value=>String(value).padStart(2,'0');

function clockAngles(time){
 const [hour,minute]=String(time).split(':').map(Number);
 return {
  hour:((hour%12)+minute/60)*30,
  minute:minute*6
 };
}

function sceneFor(time){
 const [hour]=String(time).split(':').map(Number);
 if(hour>=6&&hour<18)return 'day';
 if(hour>=18&&hour<21)return 'dusk';
 return 'night';
}

export default function ClockSkyScene({time='08:15',onTimeChange,speak=()=>{},style='colloquial',interactive=false,showGerman=true}){
 const minuteValue=useMemo(()=>{
  const [hour,minute]=String(time).split(':').map(Number);
  return hour*60+minute;
 },[time]);
 const phase=sceneFor(time);
 const angles=clockAngles(time);
 const spoken=clockAnswer(time,style);
 const hourLabel=Number(time.slice(0,2));
 const skyPosition=Math.max(0,Math.min(1,(minuteValue/1440)));
 const celestialX=34+skyPosition*292;
 const sunY=104-Math.sin(Math.max(0,Math.min(1,(hourLabel-6)/12))*Math.PI)*67;
 const moonX=34+(((hourLabel+6)%24)/24)*292;
 const moonY=104-Math.sin(Math.max(0,Math.min(1,((hourLabel+6)%24-6)/12))*Math.PI)*67;

 return <section className={'clockSky '+phase} dir="rtl" aria-label="نمایش تعاملی ساعت و چرخه شب و روز">
  <div className="clockSkyTop">
   <div><span className="clockSkyEyebrow">LEKTION 8 · DIE UHRZEIT</span>
    <h2>ساعت را ببین، بشنو و تنظیم کن</h2>
    <p>{phase==='day'?'روز · خورشید در آسمان است':phase==='dusk'?'غروب · خورشید در حال پایین رفتن است':'شب · ماه و ستاره‌ها در آسمان‌اند'}</p>
   </div>
   <span className="clockSkyPhaseIcon" aria-hidden="true">{phase==='night'?<Moon size={24}/>:<Sun size={24}/>}</span>
  </div>
  <div className="clockSkyScene" aria-hidden="true">
   <svg viewBox="0 0 360 150" role="img" className="clockSkyLandscape">
    <defs>
     <linearGradient id="clockSkyDay" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#72c8f2"/><stop offset="100%" stopColor="#d6f2ff"/></linearGradient>
     <linearGradient id="clockSkyDusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#6c65a9"/><stop offset="100%" stopColor="#f5a66f"/></linearGradient>
     <linearGradient id="clockSkyNight" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#101c48"/><stop offset="100%" stopColor="#354b83"/></linearGradient>
    </defs>
    <rect width="360" height="150" rx="18" fill={phase==='day'?'url(#clockSkyDay)':phase==='dusk'?'url(#clockSkyDusk)':'url(#clockSkyNight)'}/>
    {Array.from({length:18},(_,i)=><circle key={i} cx={(i*67+19)%350} cy={(i*37+13)%82} r={i%3===0?1.8:1.1} fill="#fff" opacity={phase==='day'?0.12:0.82}/>)}
    {phase==='day'&&<g className="clockSkyClouds" fill="#fff" opacity=".78">
     <path d="M42 54c-9 0-13-12-4-17 3-13 23-15 29-3 11-1 15 14 5 20z"/>
     <path d="M238 42c-8 0-11-10-4-14 3-11 19-12 24-2 9-1 12 11 4 16z"/>
    </g>}
    {phase!=='night'&&<circle className="clockSkySun" cx={celestialX} cy={sunY} r="18" fill="#ffd45f"/>}
    {phase==='night'&&<g className="clockSkyMoon"><circle cx={moonX} cy={moonY} r="16" fill="#f8efc3"/><circle cx={moonX+7} cy={moonY-7} r="15" fill="#263d75"/></g>}
    <path d="M0 124 Q65 91 128 122 T260 116 T360 119 V150 H0Z" fill={phase==='night'?'#182c45':'#4c9b78'}/>
    <path d="M0 137 Q78 112 150 136 T290 132 T360 135 V150 H0Z" fill={phase==='night'?'#10243b':'#347e67'}/>
   </svg>
   <div className="clockSkyDial" aria-label={'ساعت عقربه‌ای '+time}>
    <svg viewBox="0 0 180 180" role="img">
     <circle cx="90" cy="90" r="83" fill="#fff" stroke="#dbe5f2" strokeWidth="5"/>
     {Array.from({length:12},(_,i)=>{
      const rad=i*Math.PI/6;
      const x1=90+Math.sin(rad)*68,y1=90-Math.cos(rad)*68;
      const x2=90+Math.sin(rad)*75,y2=90-Math.cos(rad)*75;
      return <g key={i}><line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#64748b" strokeWidth={i%3===0?3:1.5}/><text x={90+Math.sin(rad)*54} y={94-Math.cos(rad)*54} textAnchor="middle" fontSize="11" fill="#34445e">{i||12}</text></g>;
     })}
     <line x1="90" y1="90" x2="90" y2="49" stroke="#334078" strokeWidth="6" strokeLinecap="round" transform={'rotate('+angles.hour+' 90 90)'}/>
     <line x1="90" y1="90" x2="90" y2="28" stroke="#159c88" strokeWidth="3.5" strokeLinecap="round" transform={'rotate('+angles.minute+' 90 90)'}/>
     <circle cx="90" cy="90" r="5" fill="#334078"/>
    </svg>
   </div>
  </div>
  <div className="clockSkyReadout">
   <div><span>زمان دیجیتال</span><strong dir="ltr">{time}</strong></div>
   <div><span>به آلمانی</span><strong lang="de" dir="ltr">{showGerman?spoken:"—"}</strong></div>
   {showGerman&&<button type="button" onClick={()=>speak(spoken)}><Headphones size={17}/> شنیدن تلفظ</button>}
  </div>
  {interactive&&<div className="clockSkyControls">
   <label htmlFor="clock-sky-slider">عقربه‌ها را جابه‌جا کن و تغییر آسمان را ببین</label>
   <input id="clock-sky-slider" type="range" min="0" max="1435" step="5" value={minuteValue}
    onChange={event=>onTimeChange?.(pad(Math.floor(Number(event.target.value)/60))+':'+pad(Number(event.target.value)%60))}/>
   <div className="clockSkyRangeLabels"><span>۰۰:۰۰ · نیمه‌شب</span><span>۱۲:۰۰ · ظهر</span><span>۲۳:۵۵ · شب</span></div>
   <div className="clockSkyQuickTimes">
    {['06:00','08:15','12:00','17:45','20:30','23:00'].map(value=><button type="button" key={value} aria-pressed={time===value} onClick={()=>onTimeChange?.(value)}>{value}</button>)}
   </div>
  </div>}
 </section>;
}
