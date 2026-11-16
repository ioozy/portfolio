/**
 * JSON-LD（spec 5.4；D-C81、D-C82、D-C83）：給搜尋引擎與 AI 讀的結構化資料，每頁一個 @graph。
 * 契約：純函式，只用網站上已有的欄位，不另寫文案；不放電話、地址（spec 5.4）。
 *   WebSite＋Person 全站同一個 @id（讓搜尋引擎與 AI 把各頁的她認成同一個人，和同名的 Rita Chen 分開）；Person 的 url 一律是英文首頁（＝x-default）。
 *   這一頁：首頁 ProfilePage（mainEntity＝Person，dateModified＝她確認內容的日期），案例頁 WebPage（about＝作品）。
 *   作品：大巨蛋＝ScholarlyArticle，題名、作者、期刊、期數、頁碼都從完整引用拆出來，作者照期刊順序（等於完整引用，D-C82；其他地方照舊只寫「共同作者」）；
 *   其他作品＝CreativeWork，她的角色用 Role 接在 contributor，團隊作品 genre＝「團隊作品」（CLAUDE.md）。
 */
type Node = Record<string, unknown>;

export const personId = (site: URL) => new URL('/#person', site).href;
export const websiteId = (site: URL) => new URL('/#website', site).href;
/** 作品的 @id：中英文頁同一件作品同一個 id（用不帶語言的路徑） */
export const workId = (site: URL, slug: string) => new URL(`/work/${slug}/#work`, site).href;

/** 值是空字串、undefined 或空陣列的欄位不輸出（schema 不放空值） */
function compact(o: Node): Node {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== '' && !(Array.isArray(v) && v.length === 0)));
}

export interface PersonIn {
  name: string;
  alternateName: string[];
  /** 英文首頁 */
  url: string;
  sameAs: string[];
  affiliation?: { name: string; department?: string; url?: string };
  knowsAbout: string[];
  /** 這一頁語言的一句說明：和首頁 description 同一句（主張句＋職位＋可到職），不另寫文案（D-C137） */
  description?: string;
  /** 她的照片（首頁封面那一張）的絕對網址 */
  image?: string;
  /** 語言代碼：畫面上的「語言」列寫中文與英文 */
  knowsLanguage?: string[];
}

export function personNode(site: URL, x: PersonIn): Node {
  const aff = x.affiliation && compact({ '@type': 'CollegeOrUniversity', name: x.affiliation.name, url: x.affiliation.url, department: x.affiliation.department && { '@type': 'Organization', name: x.affiliation.department } });
  return compact({ '@type': 'Person', '@id': personId(site), name: x.name, alternateName: x.alternateName, description: x.description, image: x.image, url: x.url, sameAs: x.sameAs, affiliation: aff, knowsAbout: x.knowsAbout, knowsLanguage: x.knowsLanguage });
}

export function websiteNode(site: URL, x: { name: string; alternateName: string[]; languages: string[] }): Node {
  return compact({ '@type': 'WebSite', '@id': websiteId(site), url: new URL('/', site).href, name: x.name, alternateName: x.alternateName, inLanguage: x.languages, publisher: { '@id': personId(site) } });
}

/** 完整引用：「作者、作者，〈題名〉，《期刊》第 N 期（YYYY.MM），頁 a–b。」拆不開時回傳 undefined（不輸出論文節點，不猜） */
export function parseCitation(text: string) {
  const m = text.match(/^(.+?)，〈(.+?)〉，《(.+?)》第 ?(\d+) ?期（(\d{4})\.(\d{1,2})），頁 ?(\d+)[–-](\d+)。?$/);
  if (!m) return undefined;
  const [, authors, title, journal, issue, year, mon, pageStart, pageEnd] = m;
  return { authors: authors.split('、'), title, journal, issue, published: `${year}-${mon.padStart(2, '0')}`, pageStart, pageEnd };
}

/** 大巨蛋論文：作者照期刊順序；她自己（中文名相同）指向 Person 的 @id */
export function articleNode(site: URL, slug: string, x: { citation: string; url?: string; me: string }): Node | undefined {
  const c = parseCitation(x.citation);
  if (!c) return undefined;
  return compact({
    '@type': 'ScholarlyArticle',
    '@id': workId(site, slug),
    name: c.title,
    author: c.authors.map((name) => (name === x.me ? { '@id': personId(site) } : { '@type': 'Person', name })),
    datePublished: c.published,
    isPartOf: { '@type': 'PublicationIssue', issueNumber: c.issue, isPartOf: { '@type': 'Periodical', name: c.journal } },
    pageStart: c.pageStart,
    pageEnd: c.pageEnd,
    inLanguage: 'zh-Hant-TW',
    url: x.url,
  });
}

/** 其他作品：她的角色（Role）與期間接在 contributor；團隊作品標 genre；工具放 keywords */
export function workNode(site: URL, slug: string, x: { name: string; description?: string; role?: string; start: string; end?: string; teamTag?: string; tools: string[] }): Node {
  const role = x.role && compact({ '@type': 'Role', roleName: x.role, startDate: x.start, endDate: x.end, contributor: { '@id': personId(site) } });
  return compact({ '@type': 'CreativeWork', '@id': workId(site, slug), name: x.name, description: x.description, genre: x.teamTag, contributor: role, keywords: x.tools });
}

export interface PageIn {
  url: string;
  name: string;
  description: string;
  inLanguage: string;
  /** 首頁：她確認內容的日期（profile.reviewedAt） */
  dateModified?: string;
  /** 案例頁的作品節點（沒有時這一頁是首頁 ProfilePage） */
  work?: Node;
  isPage?: boolean;
  /** 「關於我」頁：AboutPage，主體是她（D-C137） */
  isAbout?: boolean;
}

/** 這一頁的 @graph；`<` 換成 <，內容裡就算有「</script>」也關不掉標籤 */
export function pageGraph(site: URL, website: Node, person: Node, p: PageIn): string {
  const page = compact({
    '@type': p.isAbout ? 'AboutPage' : p.work || p.isPage ? 'WebPage' : 'ProfilePage',
    '@id': `${p.url}#page`,
    url: p.url,
    name: p.name,
    description: p.description,
    inLanguage: p.inLanguage,
    isPartOf: { '@id': websiteId(site) },
    dateModified: p.dateModified,
    ...(p.work ? { about: { '@id': p.work['@id'] }, author: { '@id': personId(site) } } : p.isAbout ? { mainEntity: { '@id': personId(site) }, author: { '@id': personId(site) } } : p.isPage ? { author: { '@id': personId(site) } } : { mainEntity: { '@id': personId(site) } }),
  });
  const graph = [website, person, page, ...(p.work ? [p.work] : [])];
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
}
