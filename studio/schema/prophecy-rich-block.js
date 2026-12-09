import {InlineQuote,InlineQuoteIcon} from '../components/inline-quote.js'
import {Highlight,HighlightIcon,GoldUnderline} from '../components/text-emphasis.js'
export const prophecyRichBlock={type:'block',styles:[
  {title:'Paragraph / Párrafo',value:'normal'}, {title:'Heading / Encabezado',value:'h2'},
  {title:'Subheading / Subtítulo',value:'h3'},{title:'Quote / Cita',value:'blockquote'},
],lists:[{title:'Bullet list / Viñetas',value:'bullet'},{title:'Numbered list / Lista numerada',value:'number'}],marks:{decorators:[
  {title:'Bold / Negrita',value:'strong'},{title:'Italic / Cursiva',value:'em'},
  {title:'Gold highlight / Resaltado dorado',value:'highlight',icon:HighlightIcon,component:Highlight},
  {title:'Golden underline / Subrayado dorado',value:'underline',component:GoldUnderline},
  {title:'Inline Quote / Cita en línea',value:'inlineQuote',icon:InlineQuoteIcon,component:InlineQuote},
],annotations:[{name:'link',type:'object',title:'Link / Enlace',fields:[{name:'href',type:'url',title:'URL',validation:rule=>rule.required().uri({scheme:['https']})}]}]}}
