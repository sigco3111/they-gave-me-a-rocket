export default {base:'./',server:{hmr:false},build:{target:'esnext',rollupOptions:{output:{manualChunks(id){if(id.includes('@dimforge'))return 'rapier'}}}}}
