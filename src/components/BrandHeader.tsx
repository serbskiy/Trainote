import React from 'react';
import {Text,View,TouchableOpacity,useWindowDimensions,Image} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useRouter} from 'expo-router';
import {MaterialCommunityIcons} from '@expo/vector-icons';
import {useTheme} from '@/hooks/useTheme';
import {TourAnchor} from './GuidedTour';

// Approved wordmark concept 02. Use system typography rather than an external font.
export function BrandHeader(){
 const {colors}=useTheme(),router=useRouter(),{width}=useWindowDimensions();
 const icon=(name:'bell-outline'|'cog-outline',label:string,onPress:()=>void)=><TouchableOpacity accessibilityRole="button" accessibilityLabel={label} onPress={onPress} activeOpacity={0.7} style={{width:44,height:44,alignItems:'center',justifyContent:'center'}}><MaterialCommunityIcons name={name} size={23} color={colors.textSecondary}/></TouchableOpacity>;
 return <SafeAreaView edges={['top','left','right']} style={{backgroundColor:colors.surface,borderBottomWidth:1,borderBottomColor:colors.border}}>
  <View style={{flexDirection:'row',alignItems:'center',paddingHorizontal:16,minHeight:58,width:'100%',maxWidth:1440,alignSelf:'center'}}>
   <Image source={require('../../assets/splash-icon.png')} accessible={false} style={{width:32,height:32,marginRight:6,backgroundColor:'#14151B',borderRadius:8}}/>
   <View style={{flex:1,minWidth:0,alignItems:'center',justifyContent:'center'}}>
    <Text testID="brand-wordmark" accessibilityLabel="Trainote" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{color:colors.textPrimary,fontSize:width<360?23:28,fontWeight:'800',letterSpacing:-1.5,textAlign:'left',width:'100%'}}>TRAI<Text style={{color:colors.accent}}>NOTE.</Text></Text>
   </View>
   <TourAnchor id="controls" style={{flexDirection:'row',width:88}}>{icon('bell-outline','Уведомления',()=>router.push('/notifications'))}{icon('cog-outline','Настройки',()=>router.push('/settings'))}</TourAnchor>
  </View>
 </SafeAreaView>;
}
