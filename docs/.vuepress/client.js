import { defineClientConfig } from '@vuepress/client'
import Icons from './components/Icons/Icons.vue'
import WangyiDecode from './components/WangyiDecode/WangyiDecode.vue'
import Cartoon from './components/Cartoon/Cartoon.vue'
import WaterMarker from './components/WaterMarker/WaterMarker.vue'
import PDFConvert from './components/PDFConvert/PDFConvert.vue'
import SquooshEditor from './components/SquooshEditor/SquooshEditor.vue'
// 引入ElementPlus
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
export default defineClientConfig({
  enhance({ app, router, siteData }) {
    app.component('Icons', Icons)
    app.component('Cartoon', Cartoon)
    app.component('PDFConvert', PDFConvert)
    app.component('SquooshEditor', SquooshEditor)
    app.component('WaterMarker', WaterMarker)
    app.component('WangyiDecode', WangyiDecode)
    app.use(ElementPlus)
  },
})
