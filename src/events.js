// Curated v1 / 2026-12-08. Facts are paraphrased; no third-party artwork is copied.
// Geographic pins use approximate, present-day site/city reference points, never ancient plate positions.
// A year-only record means a year, not an invented January 1. Negative years use astronomical numbering.
import { extraEvents } from './extras.js';
import { textbookEvents } from './textbook.js';
import { contemporaryEvents } from './contemporary.js';
import { worldEvents } from './world-events.js';
export const categories = {
  cosmos: {name:'宇宙', color:'#7954a0'},
  earth: {name:'地球与生命', color:'#3b7869'},
  culture: {name:'聚落与文化', color:'#225b91'},
  history: {name:'社会与历史', color:'#b83c61'},
  science: {name:'科学与技术', color:'#c45524'},
  technology: {name:'科技', color:'#2f8f9d'},
  finance: {name:'金融', color:'#c9a227'},
  personal: {name:'我的事件', color:'#272923'},
};
const record = (id,title,time,category,place,point,note,source,authority,precision='年；地点为近似参考点') =>
  ({id,title,...time,category,place,point:point ? {lat:point[0],lon:point[1]} : null,note,source,authority,precision});
const nasa='https://science.nasa.gov/universe/overview/';
const geo='https://stratigraphy.org/chart/';
const curated = [
  record('big-bang','宇宙大爆炸',{age:13.8e9},'cosmos','宇宙整体',null,'宇宙早期热密状态与膨胀的起点。它不是从某个地理地点向外爆炸；本图只给出时间环。',nasa,'NASA Science','约 138 亿年前；无单一空间地点'),
  record('recombination','原子形成，宇宙变透明',{age:13.8e9-380000},'cosmos','宇宙整体',null,'大爆炸后约 38 万年，电子与原子核结合，光得以自由传播。与大爆炸的时间环在全跨度下几乎重合。',nasa,'NASA Science','大爆炸后约 38 万年；估计值'),
  record('first-stars','第一代恒星形成',{age:13.6e9},'cosmos','早期宇宙',null,'约在大爆炸后两亿年，第一代恒星点亮宇宙。不是一颗已知恒星的精确诞生坐标。','https://science.nasa.gov/universe/graphics/?ft=Universe','NASA Science','约 136 亿年前；阶段性过程'),
  record('solar-system','太阳系形成',{age:4.6e9},'cosmos','太阳系',null,'星际气体与尘埃云坍缩，形成太阳及行星系统。今天的地表方位不适用于这段形成过程。','https://science.nasa.gov/solar-system/solar-system-facts/','NASA Science','约 46 亿年前；无地表参考点'),
  record('earth-forms','地球形成',{age:4.5e9},'earth','原始地球',null,'物质在引力作用下聚集成地球。保留为全球过程，不把它固定到今天的某座城市。','https://science.nasa.gov/earth/facts/','NASA Science','约 45 亿年前；全球过程'),
  record('early-life','早期生命的化石证据',{age:3.5e9},'earth','早期地球',null,'约 35 亿年前已有生命的化石证据。这是证据年代的保守参照，不等于生命起源的精确时刻，也不指定唯一起源地。','https://science.nasa.gov/astrobiology/learning-resources/alp/sources-of-lifes-building-blocks/','NASA Astrobiology','约 35 亿年前或更早；时间参照'),
  record('oxygen','大氧化事件',{age:2.4e9},'earth','地球大气与海洋',null,'光合微生物产生的氧开始在大气中大量积累。这是长时间过程，图中年代为约值。','https://science.nasa.gov/blogs/science-news/2026/12/02/signs-of-earths-oxygen-history-in-proteins/','NASA Science','约 24 亿年前；全球过程'),
  record('cambrian','寒武纪开始',{age:538.8e6},'earth','地球',null,'采用国际地层委员会 2026 年表的寒武纪底界，作为古生代与复杂动物生命演化的时间标志。数值年代会随测年修订。',geo,'International Commission on Stratigraphy','约 5.388 ± 0.006 亿年前；ICS 2026'),
  record('permian','二叠纪末大灭绝',{age:251.902e6},'earth','全球生态系统',null,'以二叠纪—三叠纪界线为全球性生物大灭绝的时间参照；不将整个生态过程归于一个瞬时点。',geo,'International Commission on Stratigraphy','约 2.51902 ± 0.00024 亿年前；ICS 2026'),
  record('chicxulub','希克苏鲁伯撞击',{age:66e6},'earth','今墨西哥尤卡坦半岛',[21.4,-89.5],'与白垩纪末大灭绝相关的撞击。这里使用今日陨石坑参考位置，不还原 6600 万年前大陆漂移。','https://www.nps.gov/dino/learn/nature/climatechange.htm','U.S. National Park Service','约 6600 万年前；今日遗址位置'),
  record('irhoud','杰贝尔伊尔胡德早期智人',{age:315000},'earth','摩洛哥杰贝尔伊尔胡德',[31.85,-8.87],'化石与石器记录早期智人的形态。研究给出的热释光年代约为 31.5 ± 3.4 万年；不将其解释为人类唯一诞生点。','https://doi.org/10.1038/nature22335','Richter et al., Nature (2017)','约 31.5 ± 3.4 万年前；遗址参考点'),
  record('gobekli','哥贝克力石阵建造期',{year:-9599},'culture','今土耳其 Göbekli Tepe',[37.22,38.92],'狩猎采集群体建造大型石构围合空间。图钉使用约公元前 9600 年作为建造阶段的起点。','https://whc.unesco.org/archive/2018/whc18-42com-inf8B1-en.pdf','UNESCO / ICOMOS','公元前 9600–8200 年；图钉取起点'),
  record('catalhoyuk','加泰土丘新石器聚落',{year:-7399},'culture','今土耳其 Çatalhöyük',[37.67,32.83],'密集住宅、屋顶通行与艺术遗存记录定居生活。此图使用东丘居住阶段的起点。','https://whc.unesco.org/en/list/1405/','UNESCO World Heritage Centre','公元前 7400–6200 年；图钉取起点'),
  record('writing','乌鲁克早期文字',{year:-3199},'culture','今伊拉克 Uruk',[31.32,45.64],'用约公元前 3200 年标记美索不达米亚早期楔形文字阶段；不是一次可精确到日的发明。','https://www.loc.gov/exhibitions/treasures-from-the-library-of-congress/about-this-exhibition/guiding-memory/learning-an-ancient-system-of-writing/','Library of Congress','约公元前 3200 年；遗址参考点'),
  record('giza','吉萨大金字塔建造',{year:-2549},'culture','埃及 Giza',[29.98,31.13],'以胡夫大金字塔约公元前 2550 年的建造年代，标记大型建筑与社会组织。','https://www.neh.gov/sites/default/files/2018-06/harvard_university_digital_giza_a_portal_to_the_pyramids.pdf','Harvard Digital Giza / NEH','约公元前 2550 年'),
  record('mohenjo','摩亨佐达罗城市遗存',{year:-2499},'culture','今巴基斯坦 Moenjo Daro',[27.33,68.14],'印度河文明城市遗址。图钉取第三千纪中的约公元前 2500 年，表示阶段而非建城的精确年份。','https://whc.unesco.org/en/list/138/','UNESCO World Heritage Centre','公元前第三千纪；图钉为阶段代表年'),
  record('yinxu','殷墟都城与甲骨文字',{year:-1299},'culture','中国安阳',[36.12,114.31],'晚商都城的宫殿、墓葬与甲骨文字留下了政治、信仰与文字发展的证据。','https://whc.unesco.org/en/list/1114/','UNESCO World Heritage Centre','约公元前 1300–1046 年；图钉取起点'),
  record('qin','秦统一六国',{year:-220},'history','中国咸阳',[34.33,108.71],'公元前 221 年，秦建立统一帝国。地点采用都城区域近似参考点，不表示所有征服发生在此。','https://asia.si.edu/education/educator-resources/teaching-china-with-the-smithsonian/interactives/timelines/timeline-of-chinese-history-art-and-culture/','Smithsonian National Museum of Asian Art','公元前 221 年；都城参考点'),
  record('teotihuacan','特奥蒂瓦坎城市发展',{year:100},'culture','今墨西哥 Teotihuacan',[19.69,-98.84],'以公元 1–7 世纪城市发展的阶段为参照。图钉取 100 年，不代表单一建城日。','https://whc.unesco.org/en/list/414/','UNESCO World Heritage Centre','公元 1–7 世纪；阶段代表年'),
  record('diamond','《金刚经》印本纪年',{date:'0868-05-11'},'culture','中国敦煌莫高窟',[40.04,94.81],'存世有明确纪年的印本。坐标使用出土地莫高窟，不声称印刷地点已知。','https://idp.bl.uk/wp-content/uploads/2025/01/BL.SR_.Large_.Print_.Guide_.V3.pdf','British Library / IDP','868-05-11；出土地，不是已知印刷地'),
  record('angkor','吴哥都城群发展',{year:900},'culture','柬埔寨 Angkor',[13.43,103.87],'以公元 9–15 世纪都城群阶段为参照，取 900 年代表其早期发展。','https://whc.unesco.org/en/list/668/','UNESCO World Heritage Centre','9–15 世纪；阶段代表年'),
  record('zimbabwe','大津巴布韦城市发展',{year:1100},'culture','今津巴布韦 Great Zimbabwe',[-20.27,30.93],'石构遗址记录公元 11–15 世纪绍纳文明及区域贸易联系。','https://whc.unesco.org/en/list/364/','UNESCO World Heritage Centre','11–15 世纪；阶段代表年'),
  record('gutenberg','古腾堡《圣经》印行',{year:1455},'science','德国 Mainz',[50.00,8.27],'欧洲早期大开本活字印刷书的代表。印行年代为 1454/1455 年，不把它称为世界最早印刷书。','https://guides.loc.gov/gutenberg','Library of Congress','1454/1455 年；图钉取 1455 年'),
  record('principia','《自然哲学的数学原理》出版',{year:1687},'science','英国 London',[51.51,-0.10],'牛顿的《原理》在伦敦出版。坐标取城市参考点，不表示作者当时所在地。','https://www.gla.ac.uk/myglasgow/archivespecialcollections/digitisedcollections/revolutionsinastronomy/sirisaacnewtonprincipia/','University of Glasgow Archives','1687 年；出版城市参考点'),
  record('us-declaration','美国《独立宣言》通过',{date:'1776-07-04'},'history','美国 Philadelphia',[39.95,-75.15],'大陆会议通过《独立宣言》。采用费城独立厅区域参考点；通过与后续签署不是同一天。','https://www.archives.gov/historical-docs/declaration','U.S. National Archives','1776-07-04；通过日期'),
  record('bastille','巴士底狱被攻占',{date:'1789-07-14'},'history','法国 Paris',[48.85,2.37],'以巴士底狱事件作为法国大革命中的具体地点与时刻，不把整场革命压成一个发生点。','https://www.elysee.fr/en/french-presidency/bastille-day-14-july','Élysée','1789-07-14；具体事件参考点'),
  record('first-flight','莱特兄弟动力飞行',{date:'1903-12-17'},'science','美国 Kill Devil Hills',[36.02,-75.67],'有动力、可控制的重于空气飞行器成功飞行。采用首次飞行场地参考点。','https://www.nps.gov/articles/wrightflyer.htm','U.S. National Park Service','1903-12-17；场地参考点'),
  record('un-charter','《联合国宪章》签署',{date:'1945-06-26'},'history','美国 San Francisco',[37.78,-122.42],'宪章在旧金山签署；生效日期为同年 10 月 24 日。图中钉住的是签署事件。','https://www.un.org/en/about-us/history-of-the-un/san-francisco-conference','United Nations','1945-06-26；签署地点参考点'),
  record('hiroshima','广岛原子弹爆炸',{date:'1945-08-06'},'history','日本 Hiroshima',[34.39,132.45],'原子弹在广岛市中心上空爆炸。高度轴仍表示离观察原点的地表距离，不表示爆炸高度。','https://www.city.hiroshima.lg.jp/english/overview/1029882/1009928.html','City of Hiroshima','1945-08-06；市中心近似参考点'),
  record('india','印度独立',{date:'1947-08-15'},'history','印度 Delhi',[28.61,77.21],'标记独立日期，采用首都参考点；独立与分治涉及广泛地域，不能还原为一个城市内的事件。','https://www.india.gov.in/explore-india/facts-of-india/independence-day','National Portal of India','1947-08-15；首都代表点'),
  record('transistor','点接触晶体管发明',{year:1947},'science','美国 Murray Hill',[40.68,-74.40],'贝尔实验室的半导体器件研究催生晶体管。图钉采用实验室区域参考点及年份。','https://www.computerhistory.org/siliconengine/invention-of-the-point-contact-transistor/','Computer History Museum','1947 年；实验室区域参考点'),
  record('prc','中华人民共和国成立典礼',{date:'1949-10-01'},'history','中国 Beijing',[39.91,116.40],'天安门广场举行中央人民政府成立典礼。选取可定位的典礼，不把全国历史归于单点。','https://www.mod.gov.cn/gfbw/qwfb/4851535.html','中华人民共和国国防部 / 中央党史和文献研究院','1949-10-01；典礼地点参考点'),
  record('sputnik','斯普特尼克 1 号发射',{date:'1957-10-04'},'science','今哈萨克斯坦 Baikonur',[45.92,63.34],'首颗人造地球卫星发射。这里标注地面发射场，不是运行中的卫星位置。','https://www.nasa.gov/history/dawn-of-the-space-age/','NASA History','1957-10-04；发射场参考点'),
  record('gagarin','加加林进入太空',{date:'1961-04-12'},'science','今哈萨克斯坦 Baikonur',[45.92,63.34],'首次载人轨道飞行；图钉以东方一号发射场为地理参照。','https://science.nasa.gov/resource/yuri-gagarin-first-human-in-space/','NASA Science','1961-04-12；发射场参考点'),
  record('apollo-launch','阿波罗 11 号发射',{date:'1969-07-16'},'science','美国 Kennedy Space Center',[28.61,-80.60],'人类首次登月任务从地球出发。图钉标注地面发射，不把月球坐标混入地表大圆距离。','https://www.nasa.gov/missions/apollo/apollo-11-mission-overview/','NASA','1969-07-16；发射场参考点'),
  record('moon-landing','人类首次登月',{date:'1969-07-20'},'science','月球静海',null,'阿波罗 11 号在月球着陆。月面位置不能与地球经纬度直接计算大圆距离，所以保留为仅时间定位。','https://www.nasa.gov/specials/apollo50th/missions.html','NASA','1969-07-20；地外事件，地表方位不适用'),
  record('web','万维网方案提出',{year:1989},'science','CERN，日内瓦地区',[46.23,6.05],'Tim Berners-Lee 在 CERN 提出万维网构想。与 1993 年软件开放形成同地不同时间的轨迹。','https://home.cern/science/computing/the-birth-of-the-web/','CERN','1989 年；机构参考点'),
  record('berlin','柏林墙边境开放',{date:'1989-11-09'},'history','德国 Berlin',[52.55,13.40],'以博恩霍尔默大街边境通道为参考点，标记当夜边境开放。','https://www.berlin.de/landesdenkmalamt/denkmale/highlight-berliner-mauer/mauer-denkmale/bornholmer-strasse-649637.en.php','Berlin State Monuments Office','1989-11-09；通道近似参考点'),
  record('web-open','万维网软件进入公共领域',{date:'1993-04-30'},'science','CERN，日内瓦地区',[46.23,6.05],'CERN 将万维网软件置于公共领域，扩大开放使用和传播的条件。','https://home.cern/science/computing/the-birth-of-the-web/','CERN','1993-04-30；机构参考点'),
  record('hgp','人类基因组计划完成宣布',{date:'2003-04-14'},'science','国际研究联盟',null,'国际联盟宣布完成计划目标。研究由多个国家与机构共同完成，不虚构唯一实验地点。','https://www.genome.gov/11006929/2003-release-international-consortium-completes-hgp','NHGRI / International Human Genome Sequencing Consortium','2003-04-14；跨地域协作'),
  record('higgs','希格斯相关新粒子结果公布',{date:'2012-07-04'},'science','CERN，日内瓦地区',[46.23,6.05],'ATLAS 与 CMS 公布与希格斯玻色子相符的新粒子结果。图中使用机构参考点。','https://home.cern/cern-experiments-observe-particle-consistent-with-long-sought-higgs-boson/','CERN','2012-07-04；机构参考点'),
  record('paris','《巴黎协定》通过',{date:'2015-12-12'},'history','法国 Le Bourget',[48.94,2.43],'COP21 通过气候协定。标记谈判通过的会址，而非气候变化的起点。','https://unfccc.int/process-and-meetings/the-paris-agreement','UNFCCC','2015-12-12；COP21 会址近似参考点'),
  record('covid','WHO 将 COVID-19 定性为大流行',{date:'2020-03-11'},'history','瑞士 Geneva',[46.23,6.13],'图钉对应 WHO 的公开声明；日内瓦是发布机构所在地，不是病毒起源地。','https://www.who.int/news-room/speeches/item/who-director-general-s-opening-remarks-at-the-media-briefing-on-covid-19---11-march-2020','World Health Organization','2020-03-11；声明发布机构参考点'),
  record('artemis-ii','Artemis II 载人绕月任务发射',{date:'2026-04-01'},'science','美国 Kennedy Space Center',[28.63,-80.62],'依据 NASA 2026 年任务报道收录此次发射；图钉使用肯尼迪航天中心发射场参考点。','https://www.nasa.gov/news-release/liftoff-nasa-launches-astronauts-on-historic-artemis-moon-mission/','NASA','2026-04-01；发射场近似参考点'),
  record('watt','瓦特分离式冷凝器专利',{date:'1769-01-05'},'science','英国；未指定单一参考点',null,'蒸汽机改良的一项关键专利。没有把专利授予、发明过程与后来工业应用混成一个地点。','https://blog.sciencemuseum.org.uk/james-watt-and-the-separate-condenser/','Science Museum','1769-01-05；仅时间定位'),
  record('darwin','《物种起源》出版',{date:'1859-11-24'},'science','英国 London',[51.51,-0.14],'达尔文《物种起源》第一版出版。坐标采用出版城市近似参考点，而非物种演化发生地点。','https://www.darwinproject.ac.uk/letters/darwins-letters-timeline.html','Darwin Correspondence Project / University of Cambridge','1859-11-24；出版城市参考点'),
  record('wwii','德国入侵波兰',{date:'1939-09-01'},'history','波兰；多地点进攻',null,'标记第二次世界大战在欧洲爆发的时间。进攻发生于多处，不指定虚假的唯一起点。','https://encyclopedia.ushmm.org/content/en/article/invasion-of-poland-fall-1939','United States Holocaust Memorial Museum','1939-09-01；多地点事件'),
  record('udhr','《世界人权宣言》通过',{date:'1948-12-10'},'history','法国 Paris',[48.86,2.29],'联合国大会在巴黎通过《世界人权宣言》。图钉采用巴黎夏乐宫地区近似参考点。','https://www.un.org/en/about-us/universal-declaration-of-human-rights/','United Nations','1948-12-10；会议地区参考点'),
  record('cmb-discovery','宇宙微波背景观测记录',{year:1964},'science','美国 Holmdel',[40.39,-74.19],'Penzias 与 Wilson 的天线观测记录后来被识别为宇宙微波背景证据。这里是观测地，区别于早期宇宙的再结合过程。','https://www.loc.gov/item/mss85338dig/','Library of Congress / Arno A. Penzias Papers','1964 年；观测设施近似参考点'),
  record('smallpox','全球消灭天花宣告',{date:'1980-05-08'},'history','瑞士 Geneva',[46.23,6.13],'世界卫生大会宣布全球消灭天花。图钉对应宣告机构所在地，不代表全球防疫工作只发生在日内瓦。','https://www.who.int/publications/i/item/WHA33-3','World Health Assembly / WHO','1980-05-08；宣告机构参考点'),
  record('ligo','引力波首次直接探测',{date:'2015-09-14'},'science','美国 LIGO Hanford',[46.45,-119.41],'Hanford 与 Livingston 两站探测到 GW150914。此图钉取 Hanford 测站作为参考；时间是信号到达地球之日，不是远方黑洞合并的发生时刻。','https://www.ligo.caltech.edu/page/press-release-gw150914','LIGO / Caltech / MIT','2015-09-14；双站观测，图钉取 Hanford 站'),
];

// Event threads are the editorial relation graph used by hover highlighting.
// An event is related to another when they share at least one thread.
const threadMap = {
  'big-bang': ['cosmos', 'deep-time'],
  'recombination': ['cosmos', 'deep-time'],
  'first-stars': ['cosmos', 'deep-time'],
  'solar-system': ['cosmos', 'deep-time'],
  'earth-forms': ['earth', 'deep-time'],
  'early-life': ['life', 'earth'],
  'oxygen': ['life', 'earth'],
  'cambrian': ['life', 'earth'],
  'permian': ['life', 'earth'],
  'chicxulub': ['life', 'earth'],
  'irhoud': ['human', 'africa'],
  'gobekli': ['human', 'cities', 'asia'],
  'catalhoyuk': ['human', 'cities', 'asia'],
  'writing': ['cities', 'writing', 'asia'],
  'giza': ['cities', 'africa', 'empire'],
  'mohenjo': ['cities', 'asia'],
  'yinxu': ['cities', 'writing', 'china'],
  'qin': ['china', 'empire'],
  'teotihuacan': ['cities', 'americas'],
  'diamond': ['writing', 'china', 'print'],
  'angkor': ['cities', 'asia'],
  'zimbabwe': ['cities', 'africa'],
  'gutenberg': ['print', 'writing'],
  'principia': ['science', 'print'],
  'us-declaration': ['rights', 'americas'],
  'bastille': ['rights'],
  'first-flight': ['flight', 'science', 'americas'],
  'un-charter': ['rights', 'global'],
  'hiroshima': ['war', 'nuclear', 'asia'],
  'india': ['rights', 'asia'],
  'transistor': ['computing', 'science', 'americas'],
  'prc': ['china', 'global'],
  'sputnik': ['space', 'science'],
  'gagarin': ['space', 'science'],
  'apollo-launch': ['space', 'flight', 'americas'],
  'moon-landing': ['space', 'flight'],
  'web': ['computing', 'cern'],
  'berlin': ['war', 'rights'],
  'web-open': ['computing', 'cern'],
  'hgp': ['health', 'science', 'global'],
  'higgs': ['science', 'cern'],
  'paris': ['climate', 'global'],
  'covid': ['health', 'global'],
  'artemis-ii': ['space', 'flight', 'americas'],
  'watt': ['science', 'industry'],
  'darwin': ['science', 'life'],
  'wwii': ['war'],
  'udhr': ['rights', 'global'],
  'cmb-discovery': ['science', 'cosmos', 'americas'],
  'smallpox': ['health', 'global'],
  'ligo': ['science', 'cosmos', 'americas'],
};
const curatedIds = new Set(curated.map(e => e.id));
export const events = [...curated, ...extraEvents.map(({ time, ...e }) => ({ ...e, ...time })), ...textbookEvents, ...contemporaryEvents, ...worldEvents].map(e => ({ ...e, anchor: curatedIds.has(e.id) }));
for (const e of events) {
  const threads = e.threads?.length ? e.threads : (threadMap[e.id] || []);
  e.threads = Object.freeze(threads);
}
export const THREAD_NAMES = Object.freeze([...new Set(events.flatMap(e => e.threads))].sort());

export function relatedEvents(event) {
  if (!event) return [];
  const threads = new Set(event.threads || []);
  return events.filter(other => other.id !== event.id && other.threads.some(t => threads.has(t)));
}
