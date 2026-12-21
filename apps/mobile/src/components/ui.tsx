import React from 'react';
import { Pressable, StyleSheet, Text, View, TextInput, type TextInputProps, type ViewStyle } from 'react-native';
import { color } from '../theme';

export function Heading({children}: {children: React.ReactNode}) {
  return <Text accessibilityRole="header" style={s.heading}>{children}</Text>;
}
export function Body({children, muted = false}: {children: React.ReactNode; muted?: boolean}) {
  return <Text style={[s.body, muted && s.muted]}>{children}</Text>;
}
export function Card({children, style}: {children: React.ReactNode; style?: ViewStyle}) {
  return <View style={[s.card, style]}>{children}</View>;
}
export function Button({label, onPress, variant='primary', disabled=false}: {label:string; onPress:()=>void; variant?:'primary'|'secondary'|'danger'; disabled?:boolean}) {
  return <Pressable
    accessibilityRole="button" accessibilityState={{disabled}}
    disabled={disabled} onPress={onPress}
    style={({pressed})=>[s.button, variant==='secondary'&&s.secondary,variant==='danger'&&s.danger,disabled&&s.disabled,pressed&&s.pressed]}>
    <Text style={[s.buttonLabel,variant==='secondary'&&s.secondaryLabel,variant==='danger'&&s.dangerLabel]}>{label}</Text>
  </Pressable>;
}
export function Choice({label, selected, onPress}: {label:string;selected:boolean;onPress:()=>void}) {
  return <Pressable accessibilityRole="button" accessibilityState={{selected}} onPress={onPress} style={[s.choice,selected&&s.choiceOn]}>
    <Text style={[s.choiceLabel,selected&&s.choiceLabelOn]}>{label}</Text>
  </Pressable>;
}
export function Field({label, hint, ...props}: TextInputProps & {label:string;hint?:string}) {
  return <View style={{gap:6}}>
    <Text style={s.fieldLabel}>{label}</Text>
    <TextInput {...props} accessibilityLabel={label} placeholderTextColor={color.muted} style={[s.input,props.multiline&&{minHeight:92,textAlignVertical:'top'},props.style]} />
    {hint?<Text style={s.hint}>{hint}</Text>:null}
  </View>;
}
export function Empty({children}: {children:React.ReactNode}) {
  return <View style={s.empty}><Body muted>{children}</Body></View>;
}
export function InlineError({message}: {message:string|null}) {
  return message ? <Text accessibilityRole="alert" style={s.error}>{message}</Text>:null;
}
export const ui = StyleSheet.create({
  row: {flexDirection:'row', flexWrap:'wrap', alignItems:'center', gap:10},
  column: {gap:12},
  section: {gap:12,marginBottom:20},
  label: {fontSize:16,fontWeight:'600',color:color.muted},
  sectionTitle: {fontSize:21,fontWeight:'700',color:color.text},
  value: {fontSize:34,fontWeight:'600',color:color.text,fontVariant:['tabular-nums']},
  smallValue: {fontSize:24,fontWeight:'600',color:color.text,fontVariant:['tabular-nums']},
});
const s=StyleSheet.create({
  heading:{fontSize:28,lineHeight:35,fontWeight:'700',color:color.text,letterSpacing:-.8},
  body:{fontSize:17,lineHeight:25,color:color.text},
  muted:{color:color.muted},
  card:{padding:18,gap:12,borderRadius:22,backgroundColor:color.surface,borderWidth:1,borderColor:color.line},
  button:{backgroundColor:color.primary,borderRadius:16,minHeight:52,alignItems:'center',justifyContent:'center',paddingHorizontal:16,paddingVertical:13},
  secondary:{backgroundColor:color.soft,borderColor:color.line,borderWidth:1},
  danger:{backgroundColor:color.warningBg,borderColor:color.warning,borderWidth:1},
  buttonLabel:{fontSize:17,fontWeight:'700',color:'#FFFFFF',textAlign:'center'},
  secondaryLabel:{color:color.primaryDark},
  dangerLabel:{color:color.warning},
  disabled:{opacity:.5},
  pressed:{opacity:.78},
  choice:{minHeight:44,paddingHorizontal:14,paddingVertical:10,justifyContent:'center',borderRadius:13,backgroundColor:color.surface,borderWidth:1,borderColor:color.controlBorder},
  choiceOn:{backgroundColor:color.primary,borderColor:color.primary},
  choiceLabel:{fontSize:16,color:color.text,fontWeight:'600'},
  choiceLabelOn:{color:'#FFFFFF'},
  fieldLabel:{fontSize:16,fontWeight:'600',color:color.text},
  input:{backgroundColor:color.background,borderColor:color.controlBorder,borderWidth:1,borderRadius:13,padding:14,minHeight:52,color:color.text,fontSize:18},
  hint:{fontSize:14,lineHeight:20,color:color.muted},
  empty:{backgroundColor:color.paper,borderRadius:18,padding:18},
  error:{backgroundColor:color.warningBg,borderRadius:12,padding:12,color:color.warning,fontSize:16,lineHeight:23}
});
