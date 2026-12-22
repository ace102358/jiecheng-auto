import { escape as esc } from './inventory.js';
function annualTaxFor(engine){
 const text=String(engine??"").toLowerCase();
 if(!text||/electric|\bev\b|純電|電動/.test(text))return null;
 const ccMatch=text.match(/(\d{3,5})\s*(?:cc|c\.c\.?|立方公分)?/i);
 const literMatch=text.match(/(?:^|[^\d])(\d(?:\.\d)?)\s*(?:l|t|升|渦輪|turbo)?/i);
 const cc=ccMatch?Number(ccMatch[1]):literMatch?Math.round(Number(literMatch[1])*1000):null;
 if(!cc)return null;
 const bands=[
  {max:500,license:1620,gas:2160,diesel:1296},{max:600,license:2160,gas:2880,diesel:1728},
  {max:1200,license:4320,gas:4320,diesel:2592},{max:1800,license:7120,gas:4800,diesel:2880},
  {max:2400,license:11230,gas:6180,diesel:3708},{max:3000,license:15210,gas:7200,diesel:4320},
  {max:3600,license:28220,gas:8640,diesel:5184},{max:4200,license:28220,gas:9810,diesel:5886},
  {max:4800,license:46170,gas:11220,diesel:6732},{max:5400,license:46170,gas:12180,diesel:7308},
  {max:6000,license:69690,gas:13080,diesel:7848},{max:6600,license:69690,gas:13950,diesel:8370},
  {max:7200,license:117000,gas:14910,diesel:8946},{max:8000,license:117000,gas:15720,diesel:9432},
  {max:8000,license:151200,gas:15720,diesel:9432}
 ];
 const band=bands.find(x=>cc<=x.max);if(!band)return null;
 const diesel=/柴油|diesel/.test(text),license=band.license,fuel=diesel?band.diesel:band.gas;
 return {license,fuel,total:license+fuel};
}
function annualTaxHtml(engine){
 const tax=annualTaxFor(engine);if(!tax)return '<span class="annual-tax-missing">CC 資料不足，請洽詢</span>';
 const fmt=n=>Number(n).toLocaleString("zh-TW");
 return '<span class="annual-tax-total-only">'+fmt(tax.total)+' 元<small class="annual-tax-note">牌照稅+燃料稅</small></span>';
}

const VEHICLE_EQUIPMENT_GROUPS=[
  {
    "name": "主動安全",
    "items": [
      "ACC 主動跟車",
      "AEB 自動緊急煞車",
      "後方主動煞停",
      "車道維持輔助",
      "車道偏離警示",
      "盲點偵測",
      "車道變換輔助",
      "後方交通警示",
      "前車駛離警示",
      "疲勞駕駛警示",
      "緊急閃避輔助",
      "ABS 防鎖死煞車",
      "煞車輔助系統",
      "車身動態穩定",
      "循跡防滑",
      "胎壓偵測",
      "斜坡起步輔助",
      "陡坡緩降輔助",
      "主動式差速器",
      "定速巡航"
    ]
  },
  {
    "name": "被動安全",
    "items": [
      "安全氣囊",
      "側氣簾",
      "膝部氣囊",
      "ISOFIX 兒童座椅固定",
      "防盜系統",
      "電動窗防夾",
      "兒童安全鎖"
    ]
  },
  {
    "name": "停車輔助",
    "items": [
      "倒車顯影",
      "360° 環景影像",
      "駐車雷達",
      "電子手煞車",
      "Auto Hold 自動駐車",
      "抬頭顯示器",
      "行車紀錄器"
    ]
  },
  {
    "name": "舒適配備",
    "items": [
      "全景天窗",
      "電動天窗",
      "免鑰匙／一鍵啟動",
      "遠端遙控啟動",
      "恆溫空調",
      "雙區恆溫",
      "後座出風口",
      "皮革座椅",
      "電動座椅",
      "記憶座椅",
      "加熱座椅",
      "通風座椅",
      "電動腰靠",
      "跑車座椅",
      "後座分離倒覆",
      "後座滑移",
      "後座電動調整",
      "電動方向盤調整",
      "電動尾門",
      "感應式尾門",
      "空氣濾淨系統",
      "64 色氛圍燈",
      "氛圍燈",
      "動態座椅"
    ]
  },
  {
    "name": "影音科技",
    "items": [
      "Apple CarPlay",
      "Android Auto",
      "無線 CarPlay",
      "無線 Android Auto",
      "導航系統",
      "安卓車機",
      "原廠影音／中控螢幕",
      "高階音響",
      "多功能方向盤",
      "方向盤換檔撥片",
      "數位儀表板",
      "後視鏡電動折疊",
      "後視鏡電動調整",
      "後視鏡加熱除霧"
    ]
  },
  {
    "name": "燈光與外觀",
    "items": [
      "LED 頭燈",
      "LED 日行燈",
      "LED 尾燈",
      "HID 頭燈",
      "自動感應頭燈",
      "遠近光自動切換",
      "頭燈自動水平調整",
      "轉向輔助照明",
      "前後霧燈",
      "感應式雨刷",
      "車頂行李架",
      "鋁合金輪圈",
      "AMG 套件",
      "ST-Line 套件",
      "空力套件"
    ]
  },
  {
    "name": "動力與商用",
    "items": [
      "四輪傳動",
      "電子懸吊",
      "駕駛模式切換",
      "手排變速箱",
      "木床貨斗",
      "蓬式頂棚",
      "8 速手自排"
    ]
  }
];
function vehicleEquipmentHtml(v){
 const names=[...new Set((Array.isArray(v.equipment)?v.equipment:[]).filter(name=>typeof name==='string'&&name.trim()).map(name=>name.trim()))];
 if(!names.length)return '';
 const priority=['ACC 主動跟車','AEB 自動緊急煞車','車道維持輔助','盲點偵測','360° 環景影像','全景天窗','Apple CarPlay','倒車顯影','電動尾門','恆溫空調','電動座椅'];
 const ordered=[...priority.filter(name=>names.includes(name)),...names.filter(name=>!priority.includes(name))];
 const chips=items=>items.map(name=>'<span class="vehicle-equipment-chip">'+esc(name)+'</span>').join('');
 const categoryNames=VEHICLE_EQUIPMENT_GROUPS.flatMap(group=>group.items);
 const other=names.filter(name=>!categoryNames.includes(name));
 const categories=[...VEHICLE_EQUIPMENT_GROUPS,...(other.length?[{name:'其他配備',items:other}]:[])].map(group=>({name:group.name,items:group.items.filter(name=>names.includes(name))})).filter(group=>group.items.length);
 return '<section class="vehicle-equipment"><div class="vehicle-equipment-head"><h3>車輛配備</h3><span>共 '+names.length+' 項</span></div><div class="vehicle-equipment-chips">'+chips(ordered.slice(0,8))+'</div>'+(ordered.length>8?'<details class="vehicle-equipment-more"><summary>查看更多配備</summary>'+categories.map(group=>'<section class="vehicle-equipment-group"><h4>'+esc(group.name)+'</h4><div class="vehicle-equipment-chips">'+chips(group.items)+'</div></section>').join('')+'</details>':'')+'</section>';
}
function vehicleDescriptionHtml(v){
 const description=String(v.description||'').trim();if(!description)return '<section class="vehicle-description"><h3>車輛介紹</h3><p>歡迎洽詢車輛詳細資訊。</p></section>';
 if(!Array.isArray(v.equipment)||!v.equipment.length||description.length<=140)return '<section class="vehicle-description"><h3>車輛介紹</h3><p>'+esc(description)+'</p></section>';
 const first=description.split(/\n\s*\n/)[0].trim();const usefulIntro=first.length<=140&&!/^(?:[—✅\-\s]*)(?:車輛配備|主動安全|重點配備|主要配備|輔助.*配備|被動安全)/.test(first);
 return '<section class="vehicle-description"><h3>車輛介紹</h3>'+(usefulIntro?'<p>'+esc(first)+'</p>':'')+'<details class="vehicle-equipment-more"><summary>查看完整車輛介紹</summary><p>'+esc(description)+'</p></details></section>';
}


export {annualTaxHtml,vehicleEquipmentHtml,vehicleDescriptionHtml};
