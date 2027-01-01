import { createFileRoute } from '@tanstack/react-router';
import { SettingsPage } from '@/components/locker';
export const Route=createFileRoute('/settings')({head:()=>({meta:[{title:'Your profile — outfity'},{name:'description',content:'Make your personal wardrobe yours. Manage your username, gender and email.'},{property:'og:title',content:'Your profile — outfity'},{property:'og:description',content:'A little more you.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:SettingsPage});
