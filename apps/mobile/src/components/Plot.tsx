import React from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { color } from '../theme';
import { formatNumber } from '../features/entries';
import { Body, Empty, ui } from './ui';
export type PlotPoint={timestamp:string;value:number};
export type Series={label:string;color:string;points:PlotPoint[]};
export function Plot({series,unit}: {series:Series[];unit:string}) {
  const [width,setWidth]=React.useState(0);
  const onLayout=(e:LayoutChangeEvent)=>setWidth(e.nativeEvent.layout.width);
  const all=series.flatMap(x=>x.points).filter(p=>Number.isFinite(p.value)&&Number.isFinite(new Date(p.timestamp).getTime()));
  if(all.length>1500)return <Empty>Für diesen Zeitraum sind zu viele Messpunkte für eine übersichtliche Grafik vorhanden. Wähle einen kürzeren Zeitraum; alle Einzelwerte bleiben erhalten.</Empty>;
  if(!all.length)return <Empty>Noch keine Messwerte in diesem Zeitraum.</Empty>;
  let min=Math.min(...all.map(x=>x.value)),max=Math.max(...all.map(x=>x.value));
  const pad=Math.max((max-min)*.12,unit==='kg'?.2:1);
  min=Math.max(0,min-pad);max=max+pad;
  const minTime=Math.min(...all.map(x=>new Date(x.timestamp).getTime())),maxTime=Math.max(...all.map(x=>new Date(x.timestamp).getTime()));
  const height=156;
  const at=(t:string)=>maxTime===minTime?.5:(new Date(t).getTime()-minTime)/(maxTime-minTime);
  const toY=(n:number)=>height*(1-(n-min)/(max-min));
  const short=(n:number)=>new Date(n).toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit'});
  return <View style={{gap:10}}>
    <View style={ui.row}>{series.map(s=><View key={s.label} style={styles.legend}><View style={[styles.dot,{backgroundColor:s.color}]}/><Body muted>{s.label}</Body></View>)}</View>
    <View accessible accessibilityLabel={series.map(s=>`${s.label}: ${s.points.length} Messpunkte`).join('. ')+'. Einzelwerte stehen darunter.'} style={{flexDirection:'row',alignItems:'stretch',gap:8}}>
      <View style={{width:50,justifyContent:'space-between',height:height+10}}>
        {[max,(max+min)/2,min].map((n,i)=><Text key={i} style={styles.tick}>{formatNumber(n,1)}</Text>)}
      </View>
      <View style={{flex:1,gap:8}}>
        <View onLayout={onLayout} style={[styles.plot,{height:height+10}]}>
          {[0,.5,1].map((f,i)=><View key={i} style={[styles.grid,{top:5+height*f}]}/>)}
          {width>0&&series.flatMap((s,si)=>s.points.map((p,i)=>{
            const x=at(p.timestamp),y=toY(p.value);
            return Number.isFinite(x)&&Number.isFinite(y)?<View importantForAccessibility="no" key={`${si}-${i}`} style={[styles.point,{left:5+Math.max(0,width-10)*x-4,top:5+y-4,backgroundColor:s.color}]}/>:null;
          }))}
        </View>
        <View style={{flexDirection:'row',justifyContent:'space-between'}}><Text style={styles.tick}>{short(minTime)}</Text><Text style={styles.tick}>{short(maxTime)}</Text></View>
      </View>
    </View>
    <Body muted>{unit} · Punkte zeigen erfasste Messwerte; fehlende Tage werden nicht ergänzt.</Body>
  </View>;
}
const styles=StyleSheet.create({
  legend:{flexDirection:'row',alignItems:'center',gap:6},
  dot:{width:10,height:10,borderRadius:6},
  grid:{position:'absolute',height:1,left:0,right:0,backgroundColor:color.line},
  tick:{color:color.muted,fontSize:13,fontVariant:['tabular-nums']},
  point:{position:'absolute',width:8,height:8,borderRadius:4,borderColor:'#FFFFFF',borderWidth:1},
  plot:{position:'relative',overflow:'hidden',borderRadius:8}
});
