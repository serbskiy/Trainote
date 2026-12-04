import React from 'react';
import {ActivityIndicator,Image,View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Text} from './Text';
// Real startup work only: never delay opening the workspace for branding.
export function StartupBrand({message}:{message:string}){
 return <SafeAreaView style={{flex:1,backgroundColor:'#14151B'}}><View style={{flex:1,alignItems:'center',justifyContent:'center',gap:12,padding:24}}><Image source={require('../../assets/splash-icon.png')} style={{width:112,height:112}} accessible={false}/><Text align="center" style={{fontSize:30,fontWeight:'700',letterSpacing:-1,color:'#F5F4F9'}}>TRAI<Text style={{color:'#BCA9FF',fontSize:30,fontWeight:'700',letterSpacing:-1}}>NOTE.</Text></Text><ActivityIndicator color="#BCA9FF" accessibilityLabel="Загрузка"/><Text align="center" style={{color:'#C1C0CF'}} variant="bodySmall">{message}</Text></View></SafeAreaView>;
}
