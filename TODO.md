# MongoDB Integration - Frontend Migration

**Backend ✅ Live & Tested**
✅ server.ts APIs complete
✅ /api/sales returns playground aggregation data
✅ MongoDB connected (seed pending full data)

**Current Task: app.js → API Client**
Migrating ~30 AcademiQDB calls → fetch('/api/*') while preserving exact UI/API behavior

**Migration Steps Complete in Next Update:**
1. **Auth**: AcademiQDB.authenticate() → POST /api/auth  
2. **getUsers/stats** → GET /api/users, /api/stats/users
3. **getCourses/getCourseStats** → GET /api/courses, /api/stats/courses
4. **Dashboard/Charts** → Parallel API calls
5. **All CRUD** → POST/PUT/DELETE mapped
6. **Database Explorer** → Live table metadata via API

**After Migration:** Open index.html → full MongoDB-powered app!

**Progress:** Preparing app.js API wrapper...

