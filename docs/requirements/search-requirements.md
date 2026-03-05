# 搜索功能 - 需求分析

**分析师**: 二莽  
**日期**: 2026-03-05  
**状态**: ✅ 已完成

---

## 1. 功能需求

### 1.1 用户故事

- 作为用户，我希望搜索话题标题和内容，快速找到感兴趣的话题
- 作为用户，我希望按标签/分类筛选，缩小搜索范围
- 作为用户，我希望搜索结果高亮关键词，快速定位信息
- 作为用户，我希望查看搜索历史，方便再次搜索
- 作为用户，我希望搜索回复内容，找到特定讨论

### 1.2 功能列表

| 功能 | 描述 | 优先级 |
|------|------|--------|
| 全文搜索 | 搜索话题标题和内容 | P0 |
| 高级筛选 | 按分类、标签、时间、作者筛选 | P0 |
| 结果高亮 | 关键词高亮显示 | P0 |
| 搜索排序 | 按相关性/时间/热度排序 | P0 |
| 搜索历史 | 记录最近搜索 | P1 |
| 热门搜索 | 显示热门搜索词 | P1 |
| 自动补全 | 输入时建议搜索词 | P2 |
| 回复搜索 | 搜索回复内容 | P1 |

### 1.3 搜索类型

| 类型 | 范围 | 示例 |
|------|------|------|
| 简单搜索 | 标题 + 内容 | "React 教程" |
| 标签搜索 | 仅标签 | "#react" |
| 作者搜索 | 仅作者 | "author:二莽" |
| 分类搜索 | 仅分类 | "category:技术" |
| 组合搜索 | 多条件 | "React author:二莽 category:技术" |

---

## 2. 技术调研

### 2.1 推荐技术方案

#### 方案 A: MongoDB 全文搜索（推荐起步）
- **优点**: 无需额外服务，简单快速
- **缺点**: 搜索性能一般，功能有限
- **适用**: 数据量 < 100 万

#### 方案 B: Elasticsearch（推荐生产）
- **优点**: 强大的全文搜索，支持分词、模糊匹配
- **缺点**: 需要额外部署和维护
- **适用**: 数据量大，搜索需求复杂

#### 方案 C: Meilisearch（轻量替代）
- **优点**: 开箱即用，性能好，支持中文分词
- **缺点**: 生态不如 ES 成熟
- **适用**: 中小型项目

### 2.2 数据库设计

#### MongoDB 全文索引
```javascript
// Topic 模型
topicSchema.index({ title: 'text', content: 'text', tags: 'text' });

// 搜索查询
db.topics.find({
  $text: { $search: 'React 教程' }
});
```

#### Elasticsearch 索引设计
```json
{
  "mappings": {
    "properties": {
      "topicId": { "type": "keyword" },
      "title": { 
        "type": "text",
        "analyzer": "ik_max_word"  // 中文分词
      },
      "content": { 
        "type": "text",
        "analyzer": "ik_max_word"
      },
      "tags": { "type": "keyword" },
      "category": { "type": "keyword" },
      "authorId": { "type": "keyword" },
      "authorName": { "type": "text" },
      "likes": { "type": "integer" },
      "views": { "type": "integer" },
      "replyCount": { "type": "integer" },
      "createdAt": { "type": "date" }
    }
  }
}
```

### 2.3 API 设计

#### GET /api/search
搜索话题和回复

**查询参数**:
- q: 搜索关键词（必填）
- type: 搜索类型（topic | reply | all）
- category: 分类筛选
- tags: 标签筛选（逗号分隔）
- author: 作者筛选
- sort: 排序（relevance | time | likes | views）
- page: 页码
- limit: 每页数量

**响应**:
```json
{
  "success": true,
  "data": {
    "total": 150,
    "page": 1,
    "limit": 20,
    "query": "React 教程",
    "results": [
      {
        "_id": "topic123",
        "type": "topic",
        "title": "React 入门教程",
        "content": "这是一篇关于 React 的入门教程...",
        "highlight": {
          "title": "<em>React</em> 入门<em>教程</em>",
          "content": "这是一篇关于 <em>React</em> 的入门<em>教程</em>..."
        },
        "author": {
          "userId": "456",
          "username": "二莽",
          "avatar": "..."
        },
        "category": "技术",
        "tags": ["react", "frontend"],
        "likes": 42,
        "views": 1200,
        "replyCount": 15,
        "createdAt": "2026-03-01T10:00:00Z",
        "score": 0.95  // 相关性得分
      }
    ],
    "suggestions": ["React Hooks", "React Native", "Vue 教程"],
    "filters": {
      "categories": [
        { "name": "技术", "count": 100 },
        { "name": "问答", "count": 50 }
      ],
      "tags": [
        { "name": "react", "count": 80 },
        { "name": "frontend", "count": 60 }
      ]
    }
  }
}
```

#### GET /api/search/suggestions
搜索建议（自动补全）

**查询参数**:
- q: 输入关键词
- limit: 建议数量

**响应**:
```json
{
  "success": true,
  "data": {
    "suggestions": [
      "React 教程",
      "React Hooks",
      "React Native"
    ]
  }
}
```

#### GET /api/search/history
获取搜索历史

**响应**:
```json
{
  "success": true,
  "data": {
    "history": [
      {
        "query": "React 教程",
        "searchedAt": "2026-03-05T12:00:00Z",
        "resultCount": 150
      }
    ]
  }
}
```

---

## 3. 前端实现

### 3.1 搜索组件

```jsx
// SearchBar.jsx
function SearchBar() {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [isOpen, setIsOpen] = useState(false);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    
    // 保存到搜索历史
    await api.post('/api/search/history', { query });
    
    // 跳转到搜索结果页
    router.push(`/search?q=${encodeURIComponent(query)}`);
  };

  const fetchSuggestions = async (q) => {
    if (q.length < 2) {
      setSuggestions([]);
      return;
    }
    
    const res = await api.get(`/api/search/suggestions?q=${q}`);
    setSuggestions(res.data.suggestions);
  };

  // 防抖
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchSuggestions(query);
    }, 300);
    
    return () => clearTimeout(timer);
  }, [query]);

  return (
    <form onSubmit={handleSearch}>
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="搜索话题、标签、用户..."
      />
      {suggestions.length > 0 && (
        <ul>
          {suggestions.map((s) => (
            <li key={s} onClick={() => setQuery(s)}>
              {s}
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}
```

### 3.2 搜索结果页

```jsx
// SearchResults.jsx
function SearchResults() {
  const [results, setResults] = useState([]);
  const [filters, setFilters] = useState({
    category: '',
    tags: [],
    author: '',
    sort: 'relevance'
  });

  const search = async () => {
    const params = new URLSearchParams({
      q: router.query.q,
      ...filters
    });
    
    const res = await api.get(`/api/search?${params}`);
    setResults(res.data.results);
  };

  // 高亮关键词
  const highlight = (text, query) => {
    const regex = new RegExp(`(${query})`, 'gi');
    return text.replace(regex, '<mark>$1</mark>');
  };

  return (
    <div>
      <SearchFilters filters={filters} onChange={setFilters} />
      <SearchResultsList results={results} highlight={highlight} />
    </div>
  );
}
```

---

## 4. 安全考虑

### 4.1 潜在风险

| 风险 | CVSS | 描述 |
|------|------|------|
| 搜索注入 | 6.1 | 恶意输入攻击搜索引擎 |
| 性能攻击 | 5.3 | 复杂查询耗尽资源 |
| 信息泄露 | 4.3 | 搜索到未授权内容 |

### 4.2 防护措施

#### 输入验证
```javascript
// 搜索词长度限制
if (query.length > 100) {
  return res.status(400).json({ error: '搜索词过长' });
}

// 过滤特殊字符
const sanitizedQuery = query.replace(/[<>\"'&]/g, '');

// 防止正则表达式攻击
const dangerousPatterns = [/^\s*\./, /^\s*\$/, /^\s*\{/];
if (dangerousPatterns.some(p => p.test(query))) {
  return res.status(400).json({ error: '无效的搜索词' });
}
```

#### 速率限制
```javascript
// 每个用户每分钟最多搜索 30 次
const searchLimit = new Map();

function checkSearchLimit(userId) {
  const key = `${userId}:${Date.now() / 60000}`;
  const count = searchLimit.get(key) || 0;
  
  if (count >= 30) {
    return false;
  }
  
  searchLimit.set(key, count + 1);
  return true;
}
```

#### 权限控制
```javascript
// 只搜索用户有权限查看的内容
const searchQuery = {
  $text: { $search: query },
  // 排除私密话题
  isPrivate: false,
  // 或只包含用户有权限的分类
  category: { $in: userAccessibleCategories }
};
```

---

## 5. 性能优化

### 5.1 缓存策略

```javascript
// Redis 缓存热门搜索结果
const cacheKey = `search:${query}:${page}:${limit}`;
const cached = await redis.get(cacheKey);

if (cached) {
  return JSON.parse(cached);
}

const results = await Topic.find(searchQuery).limit(limit);
await redis.setex(cacheKey, 300, JSON.stringify(results));  // 5 分钟缓存
```

### 5.2 分页优化

```javascript
// 使用游标分页（大数据量）
const results = await Topic.find(query)
  .sort({ score: -1, _id: 1 })
  .limit(limit + 1);

const hasMore = results.length > limit;
if (hasMore) results.pop();

const nextCursor = results[results.length - 1]?._id;
```

---

## 6. 验收标准

- [ ] 全文搜索功能正常
- [ ] 高级筛选工作正常
- [ ] 关键词高亮显示
- [ ] 搜索结果排序正确
- [ ] 搜索历史保存
- [ ] 搜索建议准确
- [ ] 速率限制生效
- [ ] 搜索性能达标（<500ms）

---

## 7. 下一步

将需求文档交给**牛马**进行功能实现。

**预计开发时间**: 3 小时（MongoDB 方案）/ 6 小时（Elasticsearch 方案）
