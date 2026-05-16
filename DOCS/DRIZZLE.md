## Migrating to Relational Queries version 2

WARNING

This page explains concepts available on drizzle versions `1.0.0-beta.1` and higher.

```
npm i drizzle-orm@beta
npm i drizzle-kit@beta -D
```

```
yarn add drizzle-orm@beta
yarn add drizzle-kit@beta -D
```

```
pnpm add drizzle-orm@beta
pnpm add drizzle-kit@beta -D
```

```
bun add drizzle-orm@beta
bun add drizzle-kit@beta -D
```

### API changes[](https://orm.drizzle.team/docs/relations-v1-v2#api-changes)

#### What is working differently from v1[](https://orm.drizzle.team/docs/relations-v1-v2#what-is-working-differently-from-v1)

One of the biggest updates were in **Relations Schema definition**

The first difference is that you no longer need to specify `relations` for each table separately in different objects and then pass them all to `drizzle()` along with your schema. In Relational Queries v2, you now have one dedicated place to specify all the relations for all the tables you need.

The `r` parameter in the callback provides comprehensive autocomplete functionality - including all tables from your schema and functions such as `one`, `many`, and `through` - essentially offering everything you need to specify your relations.

```
// relations.ts
import * as schema from "./schema"
import { defineRelations } from "drizzle-orm"

export const relations = defineRelations(schema, (r) => ({
    ...
}));
```

```
// index.ts
import { relations } from "./relations"
import { drizzle } from "drizzle-orm/..."

const db = drizzle(process.env.DATABASE_URL, { relations })
```

##### What is different?[](https://orm.drizzle.team/docs/relations-v1-v2#what-is-different)

```
import * as p from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

export const users = p.pgTable('users', {
id: p.integer().primaryKey(),
name: p.text(),
invitedBy: p.integer('invited_by'),
});

export const posts = p.pgTable('posts', {
id: p.integer().primaryKey(),
content: p.text(),
authorId: p.integer('author_id'),
});
```

**One place for all your relations**

❌ v1

```
import { relations } from "drizzle-orm/_relations";
import { users, posts } from './schema';

export const usersRelation = relations(users, ({ one, many }) => ({
  invitee: one(users, {
    fields: [users.invitedBy],
    references: [users.id],
  }),
  posts: many(posts),
}));

export const postsRelation = relations(posts, ({ one, many }) => ({
  author: one(users, {
    fields: [posts.authorId],
    references: [users.id],
  }),
}));
```

✅ v2

```
import { defineRelations } from "drizzle-orm";
import * as schema from "./schema";

export const relations = defineRelations(schema, (r) => ({
  users: {
    invitee: r.one.users({
      from: r.users.invitedBy,
      to: r.users.id,
    }),
    posts: r.many.posts(),
  },
  posts: {
    author: r.one.users({
      from: r.posts.authorId,
      to: r.users.id,
    }),
  },
}));
```

You can still separate it into different `parts`, and you can make the parts any size you want

```
import { defineRelations, defineRelationsPart } from 'drizzle-orm';
import * as schema from "./schema";

export const relations = defineRelations(schema, (r) => ({
  users: {
    invitee: r.one.users({
      from: r.users.invitedBy,
      to: r.users.id,
    }),
    posts: r.many.posts(),
  }
}));

export const part = defineRelationsPart(schema, (r) => ({
  posts: {
    author: r.one.users({
      from: r.posts.authorId,
      to: r.users.id,
    }),
  }
}));
```

and then you can provide it to the db instance

```
const db = drizzle(process.env.DB_URL, { relations: { ...relations, ...part } })
```

**Define `many` without `one`**

In v1, if you wanted only the `many` side of a relationship, you had to specify the `one` side on the other end, which made for a poor developer experience.

In v2, you can simply use the `many` side without any additional steps

❌ v1

```
import { relations } from "drizzle-orm/_relations";
import { users, posts } from './schema';

export const usersRelation = relations(users, ({ one, many }) => ({
  posts: many(posts),
}));

export const postsRelation = relations(posts, ({ one, many }) => ({
  author: one(users, {
    fields: [posts.authorId],
    references: [users.id],
  }),
}));
```

✅ v2

```
import { defineRelations } from "drizzle-orm";
import * as schema from "./schema";

export const relations = defineRelations(schema, (r) => ({
  users: {
    posts: r.many.posts({
      from: r.users.id,
      to: r.posts.authorId,
    }),
  },
}));
```

**New `optional` option**

`optional: false` at the type level makes the `author` key in the `posts` object required. This should be used when you are certain that this specific entity will always exist.

❌ v1

✅ v2

```
import { defineRelations } from "drizzle-orm";
import * as schema from "./schema";

export const relations = defineRelations(schema, (r) => ({
  users: {
    posts: r.many.posts({
      from: r.users.id,
      to: r.posts.authorId,
      optional: false,
    }),
  },
}));
```

**No modes in `drizzle()`**

We found a way to use the same strategy for all MySQL dialects, so there’s no need to specify them

❌ v1

```
import * as schema from './schema'

const db = drizzle(process.env.DATABASE_URL, { mode: "planetscale", schema });
// or
const db = drizzle(process.env.DATABASE_URL, { mode: "default", schema });
```

✅ v2

```
import { relations } from './relations'

const db = drizzle(process.env.DATABASE_URL, { relations });
```

**`from` and `to` upgrades**

We’ve renamed `fields` to `from` and `references` to `to`, and we made both accept either a single value or an array

❌ v1

```
...
author: one(users, {
  fields: [posts.authorId],
  references: [users.id],
}),
...
```

✅ v2

```
...
author: r.one.users({
  from: r.posts.authorId,
  to: r.users.id,
}),
...
```

```
...
author: r.one.users({
  from: [r.posts.authorId],
  to: [r.users.id],
}),
...
```

**`relationName` -> `alias`**

❌ v1

```
import { relations } from "drizzle-orm/_relations";
import { users, posts } from './schema';

export const postsRelation = relations(posts, ({ one }) => ({
  author: one(users, {
    fields: [posts.authorId],
    references: [users.id],
  relationName: "author_post",
  }),
}));
```

✅ v2

```
import { defineRelations } from "drizzle-orm";
import * as schema from "./schema";

export const relations = defineRelations(schema, (r) => ({
  posts: {
    author: r.one.users({
      from: r.posts.authorId,
      to: r.users.id,
      alias: "author_post",
    }),
  },
}));
```

**`custom types` new functions**

There are a few new function were added to custom types, so you can control how data is mapped on Relational Queries v2:

Optional mapping function, that is used for transforming data returned by transformed to JSON in database data to desired format For example, when querying bigint column via [RQB](https://orm.drizzle.team/docs/rqb-v2) or [JSON functions](https://orm.drizzle.team/docs/json-functions), the result field will be returned as it’s string representation, as opposed to bigint from regular query To handle that, we need a separate function to handle such field’s mapping:

```
fromJson(value: string): bigint {
return BigInt(value);
},
```

It’ll cause the returned data to change from:

```
{
customField: "5044565289845416380";
}
```

to:

```
{
customField: 5044565289845416380n;
}
```

Optional selection modifier function, that is used for modifying selection of column inside [JSON functions](https://orm.drizzle.team/docs/json-functions) Additional mapping that could be required for such scenarios can be handled using fromJson function Used by [relational queries](https://orm.drizzle.team/docs/rqb-v2)

For example, when using bigint we need to cast field to text to preserve data integrity

```
forJsonSelect(identifier: SQL, sql: SQLGenerator, arrayDimensions?: number): SQL {
return sql`${identifier}::text`
},
```

This will change query from:

```
SELECT
row_to_json("t".*)
FROM
(
SELECT
"table"."custom_bigint" AS "bigint"
FROM
"table"
) AS "t"
```

to:

```
SELECT
row_to_json("t".*)
FROM
(
SELECT
"table"."custom_bigint"::text AS "bigint"
FROM
"table"
) AS "t"
```

Returned by query object will change from:

```
{
bigint: 5044565289845416000; // Partial data loss due to direct conversion to JSON format
}
```

to:

```
{
bigint: "5044565289845416380"; // Data is preserved due to conversion of field to text before JSON-ification
}
```

✅ v2

```
const customBytes = customType<{
 data: Buffer;
 driverData: Buffer;
 jsonData: string;
 }>({
 dataType: () => 'bytea',
 fromJson: (value) => {
 return Buffer.from(value.slice(2, value.length), 'hex');
 },
 forJsonSelect: (identifier, sql, arrayDimensions) =>
 sql`${identifier}::text${sql.raw('[]'.repeat(arrayDimensions ?? 0))}`,
 });
```

##### What is new?[](https://orm.drizzle.team/docs/relations-v1-v2#what-is-new)

**`through` for many-to-many relations**

Previously, you would need to query through a junction table and then map it out for every response

You don’t need to do it now!

```
import * as p from "drizzle-orm/pg-core";

export const users = p.pgTable("users", {
  id: p.integer().primaryKey(),
  name: p.text(),
  verified: p.boolean().notNull(),
});

export const groups = p.pgTable("groups", {
  id: p.integer().primaryKey(),
  name: p.text(),
});

export const usersToGroups = p.pgTable(
  "users_to_groups",
  {
    userId: p
      .integer("user_id")
      .notNull()
      .references(() => users.id),
    groupId: p
      .integer("group_id")
      .notNull()
      .references(() => groups.id),
  },
  (t) => [p.primaryKey({ columns: [t.userId, t.groupId] })]
);
```

❌ v1

```
export const usersRelations = relations(users, ({ many }) => ({
  usersToGroups: many(usersToGroups),
}));

export const groupsRelations = relations(groups, ({ many }) => ({
  usersToGroups: many(usersToGroups),
}));

export const usersToGroupsRelations = relations(usersToGroups, ({ one }) => ({
  group: one(groups, {
    fields: [usersToGroups.groupId],
    references: [groups.id],
  }),
  user: one(users, {
    fields: [usersToGroups.userId],
    references: [users.id],
  }),
}));
```

```
// Query example
const response = await db.query.users.findMany({
  with: {
    usersToGroups: {
      columns: {},
      with: {
        group: true,
      },
    },
  },
});
```

✅ v2

```
import * as schema from './schema';
import { defineRelations } from 'drizzle-orm';

export const relations = defineRelations(schema, (r) => ({
  users: {
    groups: r.many.groups({
      from: r.users.id.through(r.usersToGroups.userId),
      to: r.groups.id.through(r.usersToGroups.groupId),
    }),
  },
  groups: {
    participants: r.many.users(),
  },
}));
```

```
// Query example
const response = await db.query.users.findMany({
  with: {
    groups: true,
  },
});
```

**Predefined filters**

❌ v1

✅ v2

```
import * as schema from './schema';
import { defineRelations } from 'drizzle-orm';

export const relations = defineRelations(schema,
  (r) => ({
    groups: {
      verifiedUsers: r.many.users({
        from: r.groups.id.through(r.usersToGroups.groupId),
        to: r.users.id.through(r.usersToGroups.userId),
        where: {
          verified: true,
        },
      }),
    },
  })
);
```

```
// Query example: get groups with all verified users
const response = await db.query.groups.findMany({
  with: {
    verifiedUsers: true,
  },
});
```

##### `where` is now object[](https://orm.drizzle.team/docs/relations-v1-v2#where-is-now-object)

❌ v1

```
const response = db._query.users.findMany({
  where: (users, { eq }) => eq(users.id, 1),
});
```

✅ v2

```
const response = db.query.users.findMany({
  where: {
    id: 1,
  },
});
```

For a complete API Reference please check our [Select Filters docs](https://orm.drizzle.team/docs/rqb-v2#select-filters)

Complex filter example using RAW

```
// schema.ts
import { integer, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: integer("id").primaryKey(),
  name: text("name"),
  email: text("email").notNull(),
  age: integer("age"),
  createdAt: timestamp("created_at").defaultNow(),
  lastLogin: timestamp("last_login"),
  subscriptionEnd: timestamp("subscription_end"),
  lastActivity: timestamp("last_activity"),
  preferences: jsonb("preferences"),      // JSON column for user settings/preferences
  interests: text("interests").array(),     // Array column for user interests
});
```

```
const response = db.query.users.findMany({
  where: {
    AND: [
      {
        OR: [
          { RAW: (table) => sql`LOWER(${table.name}) LIKE 'john%'` },
          { name: { ilike: "jane%" } },
        ],
      },
      {
        OR: [
          { RAW: (table) => sql`${table.preferences}->>'theme' = 'dark'` },
          { RAW: (table) => sql`${table.preferences}->>'theme' IS NULL` },
        ],
      },
      { RAW: (table) => sql`${table.age} BETWEEN 25 AND 35` },
    ],
  },
});
```

##### `orderBy` is now object[](https://orm.drizzle.team/docs/relations-v1-v2#orderby-is-now-object)

❌ v1

```
const response = db._query.users.findMany({
  orderBy: (users, { asc }) => [asc(users.id)],
});
```

✅ v2

```
const response = db.query.users.findMany({
  orderBy: { id: "asc" },
});
```

##### Filtering by relations[](https://orm.drizzle.team/docs/relations-v1-v2#filtering-by-relations)

❌ v1

✅ v2

Example: Get all users whose ID>10 and who have at least one post with content starting with “M”

```
const usersWithPosts = await db.query.usersTable.findMany({
  where: {
    id: {
      gt: 10
    },
    posts: {
      content: {
        like: 'M%'
      }
    }
  },
});
```

❌ v1

✅ v2

```
await db.query.posts.findMany({
limit: 5,
offset: 2, // correct ✅
with: {
comments: {
offset: 3, // correct ✅
limit: 3,
},
},
});
```

#### How to migrate relations schema definition from v1 to v2[](https://orm.drizzle.team/docs/relations-v1-v2#how-to-migrate-relations-schema-definition-from-v1-to-v2)

##### **Option 1**: Using `drizzle-kit pull`[](https://orm.drizzle.team/docs/relations-v1-v2#option-1-using-drizzle-kit-pull)

In new version `drizzle-kit pull` supports pulling `relations.ts` file in a new syntax:

##### Step 1[](https://orm.drizzle.team/docs/relations-v1-v2#step-1)

```
npx drizzle-kit pull
```

```
yarn drizzle-kit pull
```

```
pnpm drizzle-kit pull
```

```
bunx drizzle-kit pull
```

#### Step 2[](https://orm.drizzle.team/docs/relations-v1-v2#step-2)

Transfer generated relations code from `drizzle/relations.ts` to the file you are using to specify your relations

```
 ├ 📂 drizzle
 │ ├ 📂 meta
 │ ├ 📜 migration.sql
 │ ├ 📜 relations.ts ────────┐
 │ └ 📜 schema.ts            |
 ├ 📂 src                    │
 │ ├ 📂 db                   │
 │ │ ├ 📜 relations.ts <─────┘
 │ │ └ 📜 schema.ts
 │ └ 📜 index.ts
 └ …
```

`drizzle/relations.ts` includes an import of all tables from `drizzle/schema.ts`, which looks like this:

```
import * as schema from './schema'
```

You may need to change this import to a file where ALL your schema tables are located.

If there are multiple schema files, you can do the following:

```
import * as schema1 from './schema1'
import * as schema2 from './schema2'
...
```

#### Step 3[](https://orm.drizzle.team/docs/relations-v1-v2#step-3)

Change drizzle database instance creation and provide `relations` object instead of `schema`

Before

```
import * as schema from './schema'
import { drizzle } from 'drizzle-orm/...'

const db = drizzle('<url>', { schema })
```

After

```
// should be imported from a file in Step 2
import { relations } from './relations'
import { drizzle } from 'drizzle-orm/...'

const db = drizzle('<url>', { relations })
```

If you had MySQL dialect, you can remove `mode` from `drizzle()` as long as it’s not needed in version 2

##### Manual migration[](https://orm.drizzle.team/docs/relations-v1-v2#manual-migration)

If you want to migrate manually, you can check our [Drizzle Relations section](https://orm.drizzle.team/docs/relations-v2) for the complete API reference and examples of one-to-one, one-to-many, and many-to-many relations.

#### How to migrate queries from v1 to v2[](https://orm.drizzle.team/docs/relations-v1-v2#how-to-migrate-queries-from-v1-to-v2)

##### Migrate `where` statements[](https://orm.drizzle.team/docs/relations-v1-v2#migrate-where-statements)

You can check our [Select Filters docs](https://orm.drizzle.team/docs/rqb-v2#select-filters) to see examples and a complete API reference.

With the new syntax, you can use `AND`, `OR`, `NOT`, and `RAW`, plus all the filtering operators that were previously available in Relations v1.

**Examples**

simple eq

using AND

using OR

using NOT

complex example using RAW

```
const response = db.query.users.findMany({
  where: {
    age: 15,
  },
});
```

```
select "users"."id" as "id", "users"."name" as "name"
from "users"
where ("users"."age" = $1)
```

##### Migrate `orderBy` statements[](https://orm.drizzle.team/docs/relations-v1-v2#migrate-orderby-statements)

Order by was simplified to a single object, where you specify the column and the sort direction (`asc` or `desc`)

❌ v1

```
const response = db._query.users.findMany({
  orderBy: (users, { asc }) => [asc(users.id)],
});
```

✅ v2

```
const response = db.query.users.findMany({
  orderBy: { id: "asc" },
});
```

##### Migrate `many-to-many` queries[](https://orm.drizzle.team/docs/relations-v1-v2#migrate-many-to-many-queries)

Relational Queries v1 had a very complex way of managing many-to-many queries. You had to use junction tables to query through them explicitly, and then map those tables out, like this:

```
const response = await db.query.users.findMany({
  with: {
    usersToGroups: {
      columns: {},
      with: {
        group: true,
      },
    },
  },
});
```

After upgrading to Relational Queries v2, your many-to-many relation will look like this:

```
import * as schema from './schema';
import { defineRelations } from 'drizzle-orm';

export const relations = defineRelations(schema, (r) => ({
  users: {
    groups: r.many.groups({
      from: r.users.id.through(r.usersToGroups.userId),
      to: r.groups.id.through(r.usersToGroups.groupId),
    }),
  },
  groups: {
    participants: r.many.users(),
  },
}));
```

And when you migrate your query, it will become this:

```
// Query example
const response = await db.query.users.findMany({
  with: {
    groups: true,
  },
});
```

#### Partial upgrade or how to stay on RQB v1 even after an upgrade?[](https://orm.drizzle.team/docs/relations-v1-v2#partial-upgrade-or-how-to-stay-on-rqb-v1-even-after-an-upgrade)

We’ve made an upgrade in a way, that all previous queries and relations definitions are still available for you. In this case you can migrate your codebase query by query without a need for a huge refactoring

##### Step 1: Change relations import[](https://orm.drizzle.team/docs/relations-v1-v2#step-1-change-relations-import)

To define relations using Relational Queries v1, you would need to import it from `drizzle-orm`

v1

```
import { relations } from 'drizzle-orm';
```

In Relational Queries v2 we moved it to `drizzle-orm/_relations` to give you some time for a migration

v2

```
import { relations } from "drizzle-orm/_relations";
```

##### Step 2: Replace your queries to `._query`[](https://orm.drizzle.team/docs/relations-v1-v2#step-2-replace-your-queries-to-_query)

To use Relational Queries v1 you had to write `db.query.`

v1

```
await db.query.users.findMany();
```

In Relational Queries v2, we moved it to `db._query` so that `db.query` could be used for a new syntax, while still giving you the option to use the old syntax via `db._query`.

We had a long discussion about whether we should just deprecate `db.query` and replace it with something like `db.query2` or `db.queryV2`. In the end, we decided that all new APIs should remain as simple as `db.query`, and that requiring you to replace all of your queries with `db._query` if you want to keep using the old syntax is preferable to forcing everyone in the future to use `db.queryV2`, `db.queryV3`, `db.queryV4`, etc.

v2

```
// Using RQBv1
await db._query.users.findMany();

// Using RQBv2
await db.query.users.findMany();
```

##### Step 3[](https://orm.drizzle.team/docs/relations-v1-v2#step-3-1)

Define new relations or pull them using [this guide](https://orm.drizzle.team/docs/relations-v1-v2#how-to-migrate-relations-schema-definition-from-v1-to-v2), then use them in your new queries or migrate your existing queries one by one.

### Internal changes[](https://orm.drizzle.team/docs/relations-v1-v2#internal-changes)

1.  Every `drizzle` database, `session`, `migrator` and `transaction` instance, gained 2 additional generic arguments for RQB v2 queries

**migrator**

before

```
export async function migrate<
  TSchema extends Record<string, unknown>
>(
  db: NodePgDatabase<TSchema>,
  config: MigrationConfig,
) {
  ...
}
```

now

```
export async function migrate<
 TSchema extends Record<string, unknown>,
 TRelations extends AnyRelations
>(
  db: NodePgDatabase<TSchema, TRelations>,
  config: MigrationConfig,
) {
  ...
}
```

**session**

before

```
export class NodePgSession<
  TFullSchema extends Record<string, unknown>,
  TSchema extends V1.TablesRelationalConfig,
> extends PgSession<NodePgQueryResultHKT, TFullSchema, TSchema>
```

now

```
export class NodePgSession<
  TFullSchema extends Record<string, unknown>,
  TRelations extends AnyRelations,
  TTablesConfig extends TablesRelationalConfig,
  TSchema extends V1.TablesRelationalConfig,
> extends PgSession<NodePgQueryResultHKT, TFullSchema, TRelations, TTablesConfig, TSchema>
```

**transaction**

before

```
export class NodePgTransaction<
  TFullSchema extends Record<string, unknown>,
  TSchema extends V1.TablesRelationalConfig,
> extends PgTransaction<NodePgQueryResultHKT, TFullSchema, TSchema>
```

now

```
export class NodePgTransaction<
  TFullSchema extends Record<string, unknown>,
  TRelations extends AnyRelations,
  TTablesConfig extends TablesRelationalConfig,
  TSchema extends V1.TablesRelationalConfig,
> extends PgTransaction<NodePgQueryResultHKT, TFullSchema, TRelations, TTablesConfig, TSchema>
```

**driver**

before

```
export class NodePgDatabase<
  TSchema extends Record<string, unknown> = Record<string, never>,
> extends PgDatabase<NodePgQueryResultHKT, TSchema>
```

now

```
export class NodePgDatabase<
  TSchema extends Record<string, unknown> = Record<string, never>,
  TRelations extends AnyRelations = EmptyRelations,
> extends PgDatabase<NodePgQueryResultHKT, TSchema, TRelations>
```

2.  Updated `DrizzleConfig` generic with `TRelations` argument and `relations: TRelations` field

before

```
export interface DrizzleConfig<
  TSchema extends Record<string, unknown> = Record<string, never>
> {
  logger?: boolean | Logger;
  schema?: TSchema;
  casing?: Casing;
}
```

now

```
export interface DrizzleConfig<
  TSchema extends Record<string, unknown> = Record<string, never>,
  TRelations extends AnyRelations = EmptyRelations,
> {
  logger?: boolean | Logger;
  schema?: TSchema;
  casing?: Casing;
  relations?: TRelations;
}
```

3.  The following entities have been moved from `drizzle-orm` and `drizzle-orm/relations` to `drizzle-orm/_relations`. The original imports now include new types used by Relational Queries v2, so make sure to update your imports if you intend to use the older types:

A list of all moved entities

- `Relation`
- `Relations`
- `One`
- `Many`
- `TableRelationsKeysOnly`
- `ExtractTableRelationsFromSchema`
- `ExtractObjectValues`
- `ExtractRelationsFromTableExtraConfigSchema`
- `getOperators`
- `Operators`
- `getOrderByOperators`
- `OrderByOperators`
- `FindTableByDBName`
- `DBQueryConfig`
- `TableRelationalConfig`
- `TablesRelationalConfig`
- `RelationalSchemaConfig`
- `ExtractTablesWithRelations`
- `ReturnTypeOrValue`
- `BuildRelationResult`
- `NonUndefinedKeysOnly`
- `BuildQueryResult`
- `RelationConfig`
- `extractTablesRelationalConfig`
- `relations`
- `createOne`
- `createMany`
- `NormalizedRelation`
- `normalizeRelation`
- `createTableRelationsHelpers`
- `TableRelationsHelpers`
- `BuildRelationalQueryResult`
- `mapRelationalRow`

4.  In the same manner, `${dialect}-core/query-builders/query` files were moved to `${dialect}-core/query-builders/_query` with RQB v2’s alternatives being put in their place

before

```
import { RelationalQueryBuilder, PgRelationalQuery } from './query-builders/query.ts';
```

now

```
import { _RelationalQueryBuilder, _PgRelationalQuery } from './query-builders/_query.ts';
```

## Migrating to Relational Queries version 2

WARNING

This page explains concepts available on drizzle versions `1.0.0-beta.1` and higher.

```
npm i drizzle-orm@beta
npm i drizzle-kit@beta -D
```

```
yarn add drizzle-orm@beta
yarn add drizzle-kit@beta -D
```

```
pnpm add drizzle-orm@beta
pnpm add drizzle-kit@beta -D
```

```
bun add drizzle-orm@beta
bun add drizzle-kit@beta -D
```

### API changes[](https://orm.drizzle.team/docs/relations-v1-v2#api-changes)

#### What is working differently from v1[](https://orm.drizzle.team/docs/relations-v1-v2#what-is-working-differently-from-v1)

One of the biggest updates were in **Relations Schema definition**

The first difference is that you no longer need to specify `relations` for each table separately in different objects and then pass them all to `drizzle()` along with your schema. In Relational Queries v2, you now have one dedicated place to specify all the relations for all the tables you need.

The `r` parameter in the callback provides comprehensive autocomplete functionality - including all tables from your schema and functions such as `one`, `many`, and `through` - essentially offering everything you need to specify your relations.

```
// relations.ts
import * as schema from "./schema"
import { defineRelations } from "drizzle-orm"

export const relations = defineRelations(schema, (r) => ({
    ...
}));
```

```
// index.ts
import { relations } from "./relations"
import { drizzle } from "drizzle-orm/..."

const db = drizzle(process.env.DATABASE_URL, { relations })
```

##### What is different?[](https://orm.drizzle.team/docs/relations-v1-v2#what-is-different)

```
import * as p from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

export const users = p.pgTable('users', {
id: p.integer().primaryKey(),
name: p.text(),
invitedBy: p.integer('invited_by'),
});

export const posts = p.pgTable('posts', {
id: p.integer().primaryKey(),
content: p.text(),
authorId: p.integer('author_id'),
});
```

**One place for all your relations**

❌ v1

```
import { relations } from "drizzle-orm/_relations";
import { users, posts } from './schema';

export const usersRelation = relations(users, ({ one, many }) => ({
  invitee: one(users, {
    fields: [users.invitedBy],
    references: [users.id],
  }),
  posts: many(posts),
}));

export const postsRelation = relations(posts, ({ one, many }) => ({
  author: one(users, {
    fields: [posts.authorId],
    references: [users.id],
  }),
}));
```

✅ v2

```
import { defineRelations } from "drizzle-orm";
import * as schema from "./schema";

export const relations = defineRelations(schema, (r) => ({
  users: {
    invitee: r.one.users({
      from: r.users.invitedBy,
      to: r.users.id,
    }),
    posts: r.many.posts(),
  },
  posts: {
    author: r.one.users({
      from: r.posts.authorId,
      to: r.users.id,
    }),
  },
}));
```

You can still separate it into different `parts`, and you can make the parts any size you want

```
import { defineRelations, defineRelationsPart } from 'drizzle-orm';
import * as schema from "./schema";

export const relations = defineRelations(schema, (r) => ({
  users: {
    invitee: r.one.users({
      from: r.users.invitedBy,
      to: r.users.id,
    }),
    posts: r.many.posts(),
  }
}));

export const part = defineRelationsPart(schema, (r) => ({
  posts: {
    author: r.one.users({
      from: r.posts.authorId,
      to: r.users.id,
    }),
  }
}));
```

and then you can provide it to the db instance

```
const db = drizzle(process.env.DB_URL, { relations: { ...relations, ...part } })
```

**Define `many` without `one`**

In v1, if you wanted only the `many` side of a relationship, you had to specify the `one` side on the other end, which made for a poor developer experience.

In v2, you can simply use the `many` side without any additional steps

❌ v1

```
import { relations } from "drizzle-orm/_relations";
import { users, posts } from './schema';

export const usersRelation = relations(users, ({ one, many }) => ({
  posts: many(posts),
}));

export const postsRelation = relations(posts, ({ one, many }) => ({
  author: one(users, {
    fields: [posts.authorId],
    references: [users.id],
  }),
}));
```

✅ v2

```
import { defineRelations } from "drizzle-orm";
import * as schema from "./schema";

export const relations = defineRelations(schema, (r) => ({
  users: {
    posts: r.many.posts({
      from: r.users.id,
      to: r.posts.authorId,
    }),
  },
}));
```

**New `optional` option**

`optional: false` at the type level makes the `author` key in the `posts` object required. This should be used when you are certain that this specific entity will always exist.

❌ v1

✅ v2

```
import { defineRelations } from "drizzle-orm";
import * as schema from "./schema";

export const relations = defineRelations(schema, (r) => ({
  users: {
    posts: r.many.posts({
      from: r.users.id,
      to: r.posts.authorId,
      optional: false,
    }),
  },
}));
```

**No modes in `drizzle()`**

We found a way to use the same strategy for all MySQL dialects, so there’s no need to specify them

❌ v1

```
import * as schema from './schema'

const db = drizzle(process.env.DATABASE_URL, { mode: "planetscale", schema });
// or
const db = drizzle(process.env.DATABASE_URL, { mode: "default", schema });
```

✅ v2

```
import { relations } from './relations'

const db = drizzle(process.env.DATABASE_URL, { relations });
```

**`from` and `to` upgrades**

We’ve renamed `fields` to `from` and `references` to `to`, and we made both accept either a single value or an array

❌ v1

```
...
author: one(users, {
  fields: [posts.authorId],
  references: [users.id],
}),
...
```

✅ v2

```
...
author: r.one.users({
  from: r.posts.authorId,
  to: r.users.id,
}),
...
```

```
...
author: r.one.users({
  from: [r.posts.authorId],
  to: [r.users.id],
}),
...
```

**`relationName` -> `alias`**

❌ v1

```
import { relations } from "drizzle-orm/_relations";
import { users, posts } from './schema';

export const postsRelation = relations(posts, ({ one }) => ({
  author: one(users, {
    fields: [posts.authorId],
    references: [users.id],
  relationName: "author_post",
  }),
}));
```

✅ v2

```
import { defineRelations } from "drizzle-orm";
import * as schema from "./schema";

export const relations = defineRelations(schema, (r) => ({
  posts: {
    author: r.one.users({
      from: r.posts.authorId,
      to: r.users.id,
      alias: "author_post",
    }),
  },
}));
```

**`custom types` new functions**

There are a few new function were added to custom types, so you can control how data is mapped on Relational Queries v2:

Optional mapping function, that is used for transforming data returned by transformed to JSON in database data to desired format For example, when querying bigint column via [RQB](https://orm.drizzle.team/docs/rqb-v2) or [JSON functions](https://orm.drizzle.team/docs/json-functions), the result field will be returned as it’s string representation, as opposed to bigint from regular query To handle that, we need a separate function to handle such field’s mapping:

```
fromJson(value: string): bigint {
return BigInt(value);
},
```

It’ll cause the returned data to change from:

```
{
customField: "5044565289845416380";
}
```

to:

```
{
customField: 5044565289845416380n;
}
```

Optional selection modifier function, that is used for modifying selection of column inside [JSON functions](https://orm.drizzle.team/docs/json-functions) Additional mapping that could be required for such scenarios can be handled using fromJson function Used by [relational queries](https://orm.drizzle.team/docs/rqb-v2)

For example, when using bigint we need to cast field to text to preserve data integrity

```
forJsonSelect(identifier: SQL, sql: SQLGenerator, arrayDimensions?: number): SQL {
return sql`${identifier}::text`
},
```

This will change query from:

```
SELECT
row_to_json("t".*)
FROM
(
SELECT
"table"."custom_bigint" AS "bigint"
FROM
"table"
) AS "t"
```

to:

```
SELECT
row_to_json("t".*)
FROM
(
SELECT
"table"."custom_bigint"::text AS "bigint"
FROM
"table"
) AS "t"
```

Returned by query object will change from:

```
{
bigint: 5044565289845416000; // Partial data loss due to direct conversion to JSON format
}
```

to:

```
{
bigint: "5044565289845416380"; // Data is preserved due to conversion of field to text before JSON-ification
}
```

✅ v2

```
const customBytes = customType<{
 data: Buffer;
 driverData: Buffer;
 jsonData: string;
 }>({
 dataType: () => 'bytea',
 fromJson: (value) => {
 return Buffer.from(value.slice(2, value.length), 'hex');
 },
 forJsonSelect: (identifier, sql, arrayDimensions) =>
 sql`${identifier}::text${sql.raw('[]'.repeat(arrayDimensions ?? 0))}`,
 });
```

##### What is new?[](https://orm.drizzle.team/docs/relations-v1-v2#what-is-new)

**`through` for many-to-many relations**

Previously, you would need to query through a junction table and then map it out for every response

You don’t need to do it now!

```
import * as p from "drizzle-orm/pg-core";

export const users = p.pgTable("users", {
  id: p.integer().primaryKey(),
  name: p.text(),
  verified: p.boolean().notNull(),
});

export const groups = p.pgTable("groups", {
  id: p.integer().primaryKey(),
  name: p.text(),
});

export const usersToGroups = p.pgTable(
  "users_to_groups",
  {
    userId: p
      .integer("user_id")
      .notNull()
      .references(() => users.id),
    groupId: p
      .integer("group_id")
      .notNull()
      .references(() => groups.id),
  },
  (t) => [p.primaryKey({ columns: [t.userId, t.groupId] })]
);
```

❌ v1

```
export const usersRelations = relations(users, ({ many }) => ({
  usersToGroups: many(usersToGroups),
}));

export const groupsRelations = relations(groups, ({ many }) => ({
  usersToGroups: many(usersToGroups),
}));

export const usersToGroupsRelations = relations(usersToGroups, ({ one }) => ({
  group: one(groups, {
    fields: [usersToGroups.groupId],
    references: [groups.id],
  }),
  user: one(users, {
    fields: [usersToGroups.userId],
    references: [users.id],
  }),
}));
```

```
// Query example
const response = await db.query.users.findMany({
  with: {
    usersToGroups: {
      columns: {},
      with: {
        group: true,
      },
    },
  },
});
```

✅ v2

```
import * as schema from './schema';
import { defineRelations } from 'drizzle-orm';

export const relations = defineRelations(schema, (r) => ({
  users: {
    groups: r.many.groups({
      from: r.users.id.through(r.usersToGroups.userId),
      to: r.groups.id.through(r.usersToGroups.groupId),
    }),
  },
  groups: {
    participants: r.many.users(),
  },
}));
```

```
// Query example
const response = await db.query.users.findMany({
  with: {
    groups: true,
  },
});
```

**Predefined filters**

❌ v1

✅ v2

```
import * as schema from './schema';
import { defineRelations } from 'drizzle-orm';

export const relations = defineRelations(schema,
  (r) => ({
    groups: {
      verifiedUsers: r.many.users({
        from: r.groups.id.through(r.usersToGroups.groupId),
        to: r.users.id.through(r.usersToGroups.userId),
        where: {
          verified: true,
        },
      }),
    },
  })
);
```

```
// Query example: get groups with all verified users
const response = await db.query.groups.findMany({
  with: {
    verifiedUsers: true,
  },
});
```

##### `where` is now object[](https://orm.drizzle.team/docs/relations-v1-v2#where-is-now-object)

❌ v1

```
const response = db._query.users.findMany({
  where: (users, { eq }) => eq(users.id, 1),
});
```

✅ v2

```
const response = db.query.users.findMany({
  where: {
    id: 1,
  },
});
```

For a complete API Reference please check our [Select Filters docs](https://orm.drizzle.team/docs/rqb-v2#select-filters)

Complex filter example using RAW

```
// schema.ts
import { integer, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: integer("id").primaryKey(),
  name: text("name"),
  email: text("email").notNull(),
  age: integer("age"),
  createdAt: timestamp("created_at").defaultNow(),
  lastLogin: timestamp("last_login"),
  subscriptionEnd: timestamp("subscription_end"),
  lastActivity: timestamp("last_activity"),
  preferences: jsonb("preferences"),      // JSON column for user settings/preferences
  interests: text("interests").array(),     // Array column for user interests
});
```

```
const response = db.query.users.findMany({
  where: {
    AND: [
      {
        OR: [
          { RAW: (table) => sql`LOWER(${table.name}) LIKE 'john%'` },
          { name: { ilike: "jane%" } },
        ],
      },
      {
        OR: [
          { RAW: (table) => sql`${table.preferences}->>'theme' = 'dark'` },
          { RAW: (table) => sql`${table.preferences}->>'theme' IS NULL` },
        ],
      },
      { RAW: (table) => sql`${table.age} BETWEEN 25 AND 35` },
    ],
  },
});
```

##### `orderBy` is now object[](https://orm.drizzle.team/docs/relations-v1-v2#orderby-is-now-object)

❌ v1

```
const response = db._query.users.findMany({
  orderBy: (users, { asc }) => [asc(users.id)],
});
```

✅ v2

```
const response = db.query.users.findMany({
  orderBy: { id: "asc" },
});
```

##### Filtering by relations[](https://orm.drizzle.team/docs/relations-v1-v2#filtering-by-relations)

❌ v1

✅ v2

Example: Get all users whose ID>10 and who have at least one post with content starting with “M”

```
const usersWithPosts = await db.query.usersTable.findMany({
  where: {
    id: {
      gt: 10
    },
    posts: {
      content: {
        like: 'M%'
      }
    }
  },
});
```

❌ v1

✅ v2

```
await db.query.posts.findMany({
limit: 5,
offset: 2, // correct ✅
with: {
comments: {
offset: 3, // correct ✅
limit: 3,
},
},
});
```

#### How to migrate relations schema definition from v1 to v2[](https://orm.drizzle.team/docs/relations-v1-v2#how-to-migrate-relations-schema-definition-from-v1-to-v2)

##### **Option 1**: Using `drizzle-kit pull`[](https://orm.drizzle.team/docs/relations-v1-v2#option-1-using-drizzle-kit-pull)

In new version `drizzle-kit pull` supports pulling `relations.ts` file in a new syntax:

##### Step 1[](https://orm.drizzle.team/docs/relations-v1-v2#step-1)

```
npx drizzle-kit pull
```

```
yarn drizzle-kit pull
```

```
pnpm drizzle-kit pull
```

```
bunx drizzle-kit pull
```

#### Step 2[](https://orm.drizzle.team/docs/relations-v1-v2#step-2)

Transfer generated relations code from `drizzle/relations.ts` to the file you are using to specify your relations

```
 ├ 📂 drizzle
 │ ├ 📂 meta
 │ ├ 📜 migration.sql
 │ ├ 📜 relations.ts ────────┐
 │ └ 📜 schema.ts            |
 ├ 📂 src                    │
 │ ├ 📂 db                   │
 │ │ ├ 📜 relations.ts <─────┘
 │ │ └ 📜 schema.ts
 │ └ 📜 index.ts
 └ …
```

`drizzle/relations.ts` includes an import of all tables from `drizzle/schema.ts`, which looks like this:

```
import * as schema from './schema'
```

You may need to change this import to a file where ALL your schema tables are located.

If there are multiple schema files, you can do the following:

```
import * as schema1 from './schema1'
import * as schema2 from './schema2'
...
```

#### Step 3[](https://orm.drizzle.team/docs/relations-v1-v2#step-3)

Change drizzle database instance creation and provide `relations` object instead of `schema`

Before

```
import * as schema from './schema'
import { drizzle } from 'drizzle-orm/...'

const db = drizzle('<url>', { schema })
```

After

```
// should be imported from a file in Step 2
import { relations } from './relations'
import { drizzle } from 'drizzle-orm/...'

const db = drizzle('<url>', { relations })
```

If you had MySQL dialect, you can remove `mode` from `drizzle()` as long as it’s not needed in version 2

##### Manual migration[](https://orm.drizzle.team/docs/relations-v1-v2#manual-migration)

If you want to migrate manually, you can check our [Drizzle Relations section](https://orm.drizzle.team/docs/relations-v2) for the complete API reference and examples of one-to-one, one-to-many, and many-to-many relations.

#### How to migrate queries from v1 to v2[](https://orm.drizzle.team/docs/relations-v1-v2#how-to-migrate-queries-from-v1-to-v2)

##### Migrate `where` statements[](https://orm.drizzle.team/docs/relations-v1-v2#migrate-where-statements)

You can check our [Select Filters docs](https://orm.drizzle.team/docs/rqb-v2#select-filters) to see examples and a complete API reference.

With the new syntax, you can use `AND`, `OR`, `NOT`, and `RAW`, plus all the filtering operators that were previously available in Relations v1.

**Examples**

simple eq

using AND

using OR

using NOT

complex example using RAW

```
const response = db.query.users.findMany({
  where: {
    age: 15,
  },
});
```

```
select "users"."id" as "id", "users"."name" as "name"
from "users"
where ("users"."age" = $1)
```

##### Migrate `orderBy` statements[](https://orm.drizzle.team/docs/relations-v1-v2#migrate-orderby-statements)

Order by was simplified to a single object, where you specify the column and the sort direction (`asc` or `desc`)

❌ v1

```
const response = db._query.users.findMany({
  orderBy: (users, { asc }) => [asc(users.id)],
});
```

✅ v2

```
const response = db.query.users.findMany({
  orderBy: { id: "asc" },
});
```

##### Migrate `many-to-many` queries[](https://orm.drizzle.team/docs/relations-v1-v2#migrate-many-to-many-queries)

Relational Queries v1 had a very complex way of managing many-to-many queries. You had to use junction tables to query through them explicitly, and then map those tables out, like this:

```
const response = await db.query.users.findMany({
  with: {
    usersToGroups: {
      columns: {},
      with: {
        group: true,
      },
    },
  },
});
```

After upgrading to Relational Queries v2, your many-to-many relation will look like this:

```
import * as schema from './schema';
import { defineRelations } from 'drizzle-orm';

export const relations = defineRelations(schema, (r) => ({
  users: {
    groups: r.many.groups({
      from: r.users.id.through(r.usersToGroups.userId),
      to: r.groups.id.through(r.usersToGroups.groupId),
    }),
  },
  groups: {
    participants: r.many.users(),
  },
}));
```

And when you migrate your query, it will become this:

```
// Query example
const response = await db.query.users.findMany({
  with: {
    groups: true,
  },
});
```

#### Partial upgrade or how to stay on RQB v1 even after an upgrade?[](https://orm.drizzle.team/docs/relations-v1-v2#partial-upgrade-or-how-to-stay-on-rqb-v1-even-after-an-upgrade)

We’ve made an upgrade in a way, that all previous queries and relations definitions are still available for you. In this case you can migrate your codebase query by query without a need for a huge refactoring

##### Step 1: Change relations import[](https://orm.drizzle.team/docs/relations-v1-v2#step-1-change-relations-import)

To define relations using Relational Queries v1, you would need to import it from `drizzle-orm`

v1

```
import { relations } from 'drizzle-orm';
```

In Relational Queries v2 we moved it to `drizzle-orm/_relations` to give you some time for a migration

v2

```
import { relations } from "drizzle-orm/_relations";
```

##### Step 2: Replace your queries to `._query`[](https://orm.drizzle.team/docs/relations-v1-v2#step-2-replace-your-queries-to-_query)

To use Relational Queries v1 you had to write `db.query.`

v1

```
await db.query.users.findMany();
```

In Relational Queries v2, we moved it to `db._query` so that `db.query` could be used for a new syntax, while still giving you the option to use the old syntax via `db._query`.

We had a long discussion about whether we should just deprecate `db.query` and replace it with something like `db.query2` or `db.queryV2`. In the end, we decided that all new APIs should remain as simple as `db.query`, and that requiring you to replace all of your queries with `db._query` if you want to keep using the old syntax is preferable to forcing everyone in the future to use `db.queryV2`, `db.queryV3`, `db.queryV4`, etc.

v2

```
// Using RQBv1
await db._query.users.findMany();

// Using RQBv2
await db.query.users.findMany();
```

##### Step 3[](https://orm.drizzle.team/docs/relations-v1-v2#step-3-1)

Define new relations or pull them using [this guide](https://orm.drizzle.team/docs/relations-v1-v2#how-to-migrate-relations-schema-definition-from-v1-to-v2), then use them in your new queries or migrate your existing queries one by one.

### Internal changes[](https://orm.drizzle.team/docs/relations-v1-v2#internal-changes)

1.  Every `drizzle` database, `session`, `migrator` and `transaction` instance, gained 2 additional generic arguments for RQB v2 queries

**migrator**

before

```
export async function migrate<
  TSchema extends Record<string, unknown>
>(
  db: NodePgDatabase<TSchema>,
  config: MigrationConfig,
) {
  ...
}
```

now

```
export async function migrate<
 TSchema extends Record<string, unknown>,
 TRelations extends AnyRelations
>(
  db: NodePgDatabase<TSchema, TRelations>,
  config: MigrationConfig,
) {
  ...
}
```

**session**

before

```
export class NodePgSession<
  TFullSchema extends Record<string, unknown>,
  TSchema extends V1.TablesRelationalConfig,
> extends PgSession<NodePgQueryResultHKT, TFullSchema, TSchema>
```

now

```
export class NodePgSession<
  TFullSchema extends Record<string, unknown>,
  TRelations extends AnyRelations,
  TTablesConfig extends TablesRelationalConfig,
  TSchema extends V1.TablesRelationalConfig,
> extends PgSession<NodePgQueryResultHKT, TFullSchema, TRelations, TTablesConfig, TSchema>
```

**transaction**

before

```
export class NodePgTransaction<
  TFullSchema extends Record<string, unknown>,
  TSchema extends V1.TablesRelationalConfig,
> extends PgTransaction<NodePgQueryResultHKT, TFullSchema, TSchema>
```

now

```
export class NodePgTransaction<
  TFullSchema extends Record<string, unknown>,
  TRelations extends AnyRelations,
  TTablesConfig extends TablesRelationalConfig,
  TSchema extends V1.TablesRelationalConfig,
> extends PgTransaction<NodePgQueryResultHKT, TFullSchema, TRelations, TTablesConfig, TSchema>
```

**driver**

before

```
export class NodePgDatabase<
  TSchema extends Record<string, unknown> = Record<string, never>,
> extends PgDatabase<NodePgQueryResultHKT, TSchema>
```

now

```
export class NodePgDatabase<
  TSchema extends Record<string, unknown> = Record<string, never>,
  TRelations extends AnyRelations = EmptyRelations,
> extends PgDatabase<NodePgQueryResultHKT, TSchema, TRelations>
```

2.  Updated `DrizzleConfig` generic with `TRelations` argument and `relations: TRelations` field

before

```
export interface DrizzleConfig<
  TSchema extends Record<string, unknown> = Record<string, never>
> {
  logger?: boolean | Logger;
  schema?: TSchema;
  casing?: Casing;
}
```

now

```
export interface DrizzleConfig<
  TSchema extends Record<string, unknown> = Record<string, never>,
  TRelations extends AnyRelations = EmptyRelations,
> {
  logger?: boolean | Logger;
  schema?: TSchema;
  casing?: Casing;
  relations?: TRelations;
}
```

3.  The following entities have been moved from `drizzle-orm` and `drizzle-orm/relations` to `drizzle-orm/_relations`. The original imports now include new types used by Relational Queries v2, so make sure to update your imports if you intend to use the older types:

A list of all moved entities

- `Relation`
- `Relations`
- `One`
- `Many`
- `TableRelationsKeysOnly`
- `ExtractTableRelationsFromSchema`
- `ExtractObjectValues`
- `ExtractRelationsFromTableExtraConfigSchema`
- `getOperators`
- `Operators`
- `getOrderByOperators`
- `OrderByOperators`
- `FindTableByDBName`
- `DBQueryConfig`
- `TableRelationalConfig`
- `TablesRelationalConfig`
- `RelationalSchemaConfig`
- `ExtractTablesWithRelations`
- `ReturnTypeOrValue`
- `BuildRelationResult`
- `NonUndefinedKeysOnly`
- `BuildQueryResult`
- `RelationConfig`
- `extractTablesRelationalConfig`
- `relations`
- `createOne`
- `createMany`
- `NormalizedRelation`
- `normalizeRelation`
- `createTableRelationsHelpers`
- `TableRelationsHelpers`
- `BuildRelationalQueryResult`
- `mapRelationalRow`

4.  In the same manner, `${dialect}-core/query-builders/query` files were moved to `${dialect}-core/query-builders/_query` with RQB v2’s alternatives being put in their place

before

```
import { RelationalQueryBuilder, PgRelationalQuery } from './query-builders/query.ts';
```

now

```
import { _RelationalQueryBuilder, _PgRelationalQuery } from './query-builders/_query.ts';
```

## Drizzle Queries

WARNING

This page explains concepts available on drizzle versions `1.0.0-beta.1` and higher.

```
npm i drizzle-orm@beta
npm i drizzle-kit@beta -D
```

```
yarn add drizzle-orm@beta
yarn add drizzle-kit@beta -D
```

```
pnpm add drizzle-orm@beta
pnpm add drizzle-kit@beta -D
```

```
bun add drizzle-orm@beta
bun add drizzle-kit@beta -D
```

Drizzle ORM is designed to be a thin typed layer on top of SQL. We truly believe we’ve designed the best way to operate an SQL database from TypeScript and it’s time to make it better.

Relational queries are meant to provide you with a great developer experience for querying nested relational data from an SQL database, avoiding multiple joins and complex data mappings.

It is an extension to the existing schema definition and query builder. You can opt-in to use it based on your needs. We’ve made sure you have both the best-in-class developer experience and performance.

```
import { relations } from './schema';
import { drizzle } from 'drizzle-orm/...';

const db = drizzle({ relations });

const result = await db.query.users.findMany({
with: {
posts: true
},
});
```

```
[{
id: 10,
name: "Dan",
posts: [
{
id: 1,
content: "SQL is awesome",
authorId: 10,
},
{
id: 2,
content: "But check relational queries",
authorId: 10,
}
]
}]
```

```
import { defineRelations } from "drizzle-orm";
import * as p from "drizzle-orm/pg-core";

export const posts = p.pgTable("posts", {
  id: p.integer().primaryKey(),
  content: p.text().notNull(),
  authorId: p.integer("author_id").notNull(),
});

export const users = p.pgTable("users", {
  id: p.integer().primaryKey(),
  name: p.text().notNull(),
});

export const relations = defineRelations({ users, posts }, (r) => ({
  posts: {
    author: r.one.users({
      from: r.posts.authorId,
      to: r.users.id,
    }),
  },
  users: {
    posts: r.many.users(),
  },
}));
```

Relational queries are an extension to Drizzle’s original **[query builder](https://orm.drizzle.team/docs/select)**. You need to provide all `tables` and `relations` from your schema file/files upon `drizzle()` initialization and then just use the `db.query` API.

index.ts

schema.ts

relations.ts

```
import { relations } from './relations';
import { drizzle } from 'drizzle-orm/...';

const db = drizzle({ relations });

await db.query.users.findMany(...);
```

```
import { type AnyPgColumn, boolean, integer, pgTable, primaryKey, text, timestamp } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
id: integer().primaryKey(),
name: text().notNull(),
invitedBy: integer('invited_by').references((): AnyPgColumn => users.id),
});

export const groups = pgTable('groups', {
id: integer().primaryKey(),
name: text().notNull(),
description: text(),
});

export const usersToGroups = pgTable('users_to_groups', {
id: integer().primaryKey(),
userId: integer('user_id').notNull().references(() => users.id),
groupId: integer('group_id').notNull().references(() => groups.id),
}, (t) => [
primaryKey(t.userId, t.groupId)
]);

export const posts = pgTable('posts', {
id: integer().primaryKey(),
content: text().notNull(),
authorId: integer('author_id').references(() => users.id),
createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const comments = pgTable('comments', {
id: integer().primaryKey(),
content: text().notNull(),
creator: integer().references(() => users.id),
postId: integer('post_id').references(() => posts.id),
createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const commentLikes = pgTable('comment_likes', {
id: integer().primaryKey(),
creator: integer().references(() => users.id),
commentId: integer('comment_id').references(() => comments.id),
createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});
```

```
import { defineRelations } from 'drizzle-orm';
import * as schema from './schema';

export const relations = defineRelations(schema, (r) => ({
    users: {
      invitee: r.one.users({
        from: r.users.invitedBy,
        to: r.users.id,
      }),
      groups: r.many.groups({
        from: r.users.id.through(r.usersToGroups.userId),
        to: r.groups.id.through(r.usersToGroups.groupId),
      }),
      posts: r.many.posts(),
    },
    groups: {
      users: r.many.users(),
    },
    posts: {
      author: r.one.users({
        from: r.posts.authorId,
        to: r.users.id,
      }),
      comments: r.many.comments(),
    },
    comments: {
      post: r.one.posts({
        from: r.comments.postId,
        to: r.posts.id,
      }),
      author: r.one.users({
        from: r.comments.creator,
        to: r.users.id,
      }),
      likes: r.many.commentLikes(),
    },
    commentLikes: {
      comment: r.one.comments({
        from: r.commentLikes.commentId,
        to: r.comments.id,
      }),
      author: r.one.users({
        from: r.commentLikes.creator,
        to: r.users.id,
      }),
    },
  })
);
```

Drizzle provides `.findMany()` and `.findFirst()` APIs.

### Find many[](https://orm.drizzle.team/docs/rqb-v2#find-many)

```
const users = await db.query.users.findMany();
```

```
// result type
const result: {
id: number;
name: string;
verified: boolean;
invitedBy: number | null;
}[];
```

### Find first[](https://orm.drizzle.team/docs/rqb-v2#find-first)

`.findFirst()` will add `limit 1` to the query.

```
const user = await db.query.users.findFirst();
```

```
// result type
const result: {
id: number;
name: string;
verified: boolean;
invitedBy: number | null;
};
```

### Include relations[](https://orm.drizzle.team/docs/rqb-v2#include-relations)

`With` operator lets you combine data from multiple related tables and properly aggregate results.

**Getting all posts with comments:**

```
const posts = await db.query.posts.findMany({
with: {
comments: true,
},
});
```

**Getting first post with comments:**

```
const post = await db.query.posts.findFirst({
with: {
comments: true,
},
});
```

You can chain nested with statements as much as necessary.
For any nested `with` queries Drizzle will infer types using [Core Type API](https://orm.drizzle.team/docs/goodies#type-api).

**Get all users with posts. Each post should contain a list of comments:**

```
const users = await db.query.users.findMany({
with: {
posts: {
with: {
comments: true,
},
},
},
});
```

### Partial fields select[](https://orm.drizzle.team/docs/rqb-v2#partial-fields-select)

`columns` parameter lets you include or omit columns you want to get from the database.

Drizzle performs partial selects on the query level, no additional data is transferred from the database.

Keep in mind that **a single SQL statement is outputted by Drizzle.**

**Get all posts with just `id`, `content` and include `comments`:**

```
const posts = await db.query.posts.findMany({
columns: {
id: true,
content: true,
},
with: {
comments: true,
}
});
```

**Get all posts without `content`:**

```
const posts = await db.query.posts.findMany({
columns: {
content: false,
},
});
```

When both `true` and `false` select options are present, all `false` options are ignored.

If you include the `name` field and exclude the `id` field, `id` exclusion will be redundant, all fields apart from `name` would be excluded anyways.

**Exclude and Include fields in the same query:**

```
const users = await db.query.users.findMany({
columns: {
name: true,
id: false //ignored
},
});
```

```
// result type
const users: {
name: string;
};
```

**Only include columns from nested relations:**

```
const res = await db.query.users.findMany({
columns: {},
with: {
posts: true
}
});
```

```
// result type
const res: {
posts: {
id: number,
text: string
}
}[];
```

### Nested partial fields select[](https://orm.drizzle.team/docs/rqb-v2#nested-partial-fields-select)

Just like with **[`partial select`](https://orm.drizzle.team/docs/rqb-v2#partial-select)**, you can include or exclude columns of nested relations:

```
const posts = await db.query.posts.findMany({
columns: {
id: true,
content: true,
},
with: {
comments: {
columns: {
authorId: false
}
}
}
});
```

### Select filters[](https://orm.drizzle.team/docs/rqb-v2#select-filters)

Just like in our SQL-like query builder, relational queries API lets you define filters and conditions with the list of our **[`operators`](https://orm.drizzle.team/docs/operators)**.

You can either import them from `drizzle-orm` or use from the callback syntax:

```
const users = await db.query.users.findMany({
where: {
id: 1
}
});
```

```
select * from users where id = 1
```

Find post with `id=1` and comments that were created before particular date:

```
await db.query.posts.findMany({
  where: {
    id: 1,
  },
  with: {
    comments: {
      where: {
        createdAt: { lt: new Date() },
      },
    },
  },
});
```

**List of all filter operators**

```
where: {
    OR: [],
    AND: [],
    NOT: {},
    RAW: (table) => sql`${table.id} = 1`,

    // filter by relations
    [relation]: {},

  // filter by columns
    [column]: {
      OR: [],
      AND: [],
      NOT: {},
      eq: 1,
      ne: 1,
      gt: 1,
      gte: 1,
      lt: 1,
      lte: 1,
      in: [1],
      notIn: [1],
      like: "",
      ilike: "",
      notLike: "",
      notIlike: "",
      isNull: true,
      isNotNull: true,
      arrayOverlaps: [1, 2],
      arrayContained: [1, 2],
      arrayContains: [1, 2]
    },
},
```

**Examples**

simple eq

using AND

using OR

using NOT

complex example using RAW

```
const response = db.query.users.findMany({
  where: {
    age: 15,
  },
});
```

```
select "users"."id" as "id", "users"."name" as "name"
from "users"
where ("users"."age" = 15)
```

### Relations Filters[](https://orm.drizzle.team/docs/rqb-v2#relations-filters)

With Drizzle Relations, you can filter not only by the table you’re querying but also by any table you include in the query.

**Example:** Get all `users` whose ID>10 and who have at least one post with content starting with “M”

```
const usersWithPosts = await db.query.usersTable.findMany({
  where: {
    id: {
      gt: 10
    },
    posts: {
      content: {
        like: 'M%'
      }
    }
  },
});
```

**Example:** Get all `users` with posts, only if user has at least 1 post

```
const response = db.query.users.findMany({
  with: {
    posts: true,
  },
  where: {
    posts: true,
  },
});
```

### Limit & Offset[](https://orm.drizzle.team/docs/rqb-v2#limit--offset)

Drizzle ORM provides `limit` & `offset` API for queries and for the nested entities.

**Find 5 posts:**

```
await db.query.posts.findMany({
limit: 5,
});
```

**Find posts and get 3 comments at most:**

```
await db.query.posts.findMany({
with: {
comments: {
limit: 3,
},
},
});
```

IMPORTANT

`offset` now can be used in with tables as well!

```
await db.query.posts.findMany({
limit: 5,
offset: 2, // correct ✅
with: {
comments: {
offset: 3, // correct ✅
limit: 3,
},
},
});
```

Find posts with comments from the 5th to the 10th post:

```
await db.query.posts.findMany({
with: {
comments: true,
},
  limit: 5,
  offset: 5,
});
```

### Order By[](https://orm.drizzle.team/docs/rqb-v2#order-by)

Drizzle provides API for ordering in the relational query builder.

You can use same ordering **[core API](https://orm.drizzle.team/docs/select#order-by)** or use `order by` operator from the callback with no imports.

important

When you use multiple `orderBy` statements in the same table, they will be included in the query in the same order in which you added them

```
await db.query.posts.findMany({
  orderBy: {
    id: "asc",
  },
});
```

**Order by `asc` + `desc`:**

```
  await db.query.posts.findMany({
    orderBy: { id: "asc" },
    with: {
      comments: {
        orderBy: { id: "desc" },
      },
    },
  });
```

You can also use custom `sql` in order by statement:

```
await db.query.posts.findMany({
  orderBy: (t) => sql`${t.id} asc`,
  with: {
    comments: {
      orderBy: (t, { desc }) => desc(t.id),
    },
  },
});
```

### Include custom fields[](https://orm.drizzle.team/docs/rqb-v2#include-custom-fields)

Relational query API lets you add custom additional fields. It’s useful when you need to retrieve data and apply additional functions to it.

IMPORTANT

As of now aggregations are not supported in `extras`, please use **[`core queries`](https://orm.drizzle.team/docs/select)** for that.

```
import { sql } from 'drizzle-orm';

await db.query.users.findMany({
extras: {
loweredName: sql`lower(${users.name})`,
},
})
```

```
await db.query.users.findMany({
extras: {
loweredName: (users, { sql }) => sql`lower(${users.name})`,
},
})
```

`lowerName` as a key will be included to all fields in returned object.

IMPORTANT

If you will specify `.as("<alias>")` for any extras field - drizzle will ignore it

To retrieve all users with groups, but with the fullName field included (which is a concatenation of firstName and lastName), you can use the following query with the Drizzle relational query builder.

```
const res = await db.query.users.findMany({
extras: {
fullName: (users, { sql }) => sql<string>`concat(${users.name}, " ", ${users.name})`,
},
with: {
usersToGroups: {
with: {
group: true,
},
},
},
});
```

```
// result type
const res: {
id: number;
name: string;
verified: boolean;
invitedBy: number | null;
fullName: string;
usersToGroups: {
group: {
id: number;
name: string;
description: string | null;
};
}[];
}[];
```

To retrieve all posts with comments and add an additional field to calculate the size of the post content and the size of each comment content:

```
const res = await db.query.posts.findMany({
extras: {
contentLength: (table, { sql }) => sql<number>`length(${table.content})`,
},
with: {
comments: {
extras: {
commentSize: (table, { sql }) => sql<number>`length(${table.content})`,
},
},
},
});
```

```
// result type
const res: {
id: number;
createdAt: Date;
content: string;
authorId: number | null;
contentLength: number;
comments: {
id: number;
createdAt: Date;
content: string;
creator: number | null;
postId: number | null;
commentSize: number;
}[];
};
```

### Include subqueries[](https://orm.drizzle.team/docs/rqb-v2#include-subqueries)

You can also use subqueries within Relational Queries to leverage the power of custom SQL syntax

**Get users with posts and total posts count for each user**

```
import { posts } from './schema';
import { eq } from 'drizzle-orm';

await db.query.users.findMany({
  with: {
    posts: true
  },
  extras: {
    totalPostsCount: (table) => db.$count(posts, eq(posts.authorId, table.id)),
  }
});
```

```
select "d0"."id" as "id", "d0"."name" as "name", "posts"."r" as "posts",
((select count(*) from "posts" where "posts"."author_id" = "d0"."id")) as "totalPostsCount"
from "users" as "d0"
left join lateral(
  select coalesce(json_agg(row_to_json("t".*)), '[]') as "r"
  from (select "d1"."id" as "id", "d1"."content" as "content", "d1"."author_id" as "authorId" from "posts" as "d1" where "d0"."id" = "d1"."author_id") as "t"
) as "posts" on true
```

### Prepared statements[](https://orm.drizzle.team/docs/rqb-v2#prepared-statements)

Prepared statements are designed to massively improve query performance — [see here.](https://orm.drizzle.team/docs/perf-queries)

In this section, you can learn how to define placeholders and execute prepared statements using the Drizzle relational query builder.

##### **Placeholder in `where`**[](https://orm.drizzle.team/docs/rqb-v2#placeholder-in-where)

```
const prepared = db.query.users.findMany({
    where: { id: { eq: sql.placeholder("id") } },
    with: {
      posts: {
        where: { id: 1 },
      },
    },
}).prepare("query_name");

const usersWithPosts = await prepared.execute({ id: 1 });
```

```
const prepared = db.query.users.findMany({
    where: { id: { eq: sql.placeholder("id") } },
    with: {
      posts: {
        where: { id: 1 },
      },
    },
}).prepare();

const usersWithPosts = await prepared.execute({ id: 1 });
```

```
const prepared = db.query.users.findMany({
    where: { id: { eq: sql.placeholder("id") } },
    with: {
      posts: {
        where: { id: 1 },
      },
    },
}).prepare();

const usersWithPosts = await prepared.execute({ id: 1 });
```

##### **Placeholder in `limit`**[](https://orm.drizzle.team/docs/rqb-v2#placeholder-in-limit)

```
const prepared = db.query.users.findMany({
    with: {
      posts: {
        limit: sql.placeholder("limit"),
      },
    },
  }).prepare("query_name");

const usersWithPosts = await prepared.execute({ limit: 1 });
```

```
const prepared = db.query.users.findMany({
    with: {
      posts: {
        limit: sql.placeholder("limit"),
      },
    },
  }).prepare();

const usersWithPosts = await prepared.execute({ limit: 1 });
```

```
const prepared = db.query.users.findMany({
    with: {
      posts: {
        limit: sql.placeholder("limit"),
      },
    },
  }).prepare();

const usersWithPosts = await prepared.execute({ limit: 1 });
```

##### **Placeholder in `offset`**[](https://orm.drizzle.team/docs/rqb-v2#placeholder-in-offset)

```
const prepared = db.query.users.findMany({
offset: sql.placeholder('offset'),
with: {
posts: true,
},
}).prepare('query_name');

const usersWithPosts = await prepared.execute({ offset: 1 });
```

```
const prepared = db.query.users.findMany({
offset: sql.placeholder('offset'),
with: {
posts: true,
},
}).prepare();

const usersWithPosts = await prepared.execute({ offset: 1 });
```

```
const prepared = db.query.users.findMany({
offset: sql.placeholder('offset'),
with: {
posts: true,
},
}).prepare();

const usersWithPosts = await prepared.execute({ offset: 1 });
```

##### **Multiple placeholders**[](https://orm.drizzle.team/docs/rqb-v2#multiple-placeholders)

```
const prepared = db.query.users.findMany({
    limit: sql.placeholder("uLimit"),
    offset: sql.placeholder("uOffset"),
    where: {
      OR: [{ id: { eq: sql.placeholder("id") } }, { id: 3 }],
    },
    with: {
      posts: {
        where: { id: { eq: sql.placeholder("pid") } },
        limit: sql.placeholder("pLimit"),
      },
    },
}).prepare("query_name");

const usersWithPosts = await prepared.execute({ pLimit: 1, uLimit: 3, uOffset: 1, id: 2, pid: 6 });
```

```
const prepared = db.query.users.findMany({
    limit: sql.placeholder("uLimit"),
    offset: sql.placeholder("uOffset"),
    where: {
      OR: [{ id: { eq: sql.placeholder("id") } }, { id: 3 }],
    },
    with: {
      posts: {
        where: { id: { eq: sql.placeholder("pid") } },
        limit: sql.placeholder("pLimit"),
      },
    },
}).prepare();

const usersWithPosts = await prepared.execute({ pLimit: 1, uLimit: 3, uOffset: 1, id: 2, pid: 6 });
```

```
const prepared = db.query.users.findMany({
    limit: sql.placeholder("uLimit"),
    offset: sql.placeholder("uOffset"),
    where: {
      OR: [{ id: { eq: sql.placeholder("id") } }, { id: 3 }],
    },
    with: {
      posts: {
        where: { id: { eq: sql.placeholder("pid") } },
        limit: sql.placeholder("pLimit"),
      },
    },
}).prepare();

const usersWithPosts = await prepared.execute({ pLimit: 1, uLimit: 3, uOffset: 1, id: 2, pid: 6 });
```

WARNING

This page explains concepts available on drizzle versions `1.0.0-beta.1` and higher.

```
npm i drizzle-orm@beta
npm i drizzle-kit@beta -D
```

```
yarn add drizzle-orm@beta
yarn add drizzle-kit@beta -D
```

```
pnpm add drizzle-orm@beta
pnpm add drizzle-kit@beta -D
```

```
bun add drizzle-orm@beta
bun add drizzle-kit@beta -D
```

This guide assumes familiarity with:

- **Relations Fundamentals** - get familiar with the concepts of foreign key constraints, soft relations, database normalization, etc - [read here](https://orm.drizzle.team/docs/rqb-fundamentals)
- **Declare schema** - get familiar with how to define drizzle schemas - [read here](https://orm.drizzle.team/docs/sql-schema-declaration)
- **Database connection** - get familiar with how to connect to database using drizzle - [read here](https://orm.drizzle.team/docs/get-started-postgresql)

The sole purpose of Drizzle relations is to let you query your relational data in the most simple and concise way:

Relational queries

Select with joins

```
import { drizzle } from 'drizzle-orm/…';
import { eq } from 'drizzle-orm';
import { posts, users } from './schema';

const db = drizzle(client);

const res = await db.select()
                    .from(posts)
                    .leftJoin(users, eq(posts.ownerId, users.id))
                    .orderBy(posts.id)
const mappedResult =
```

### `one()`[](https://orm.drizzle.team/docs/relations-v2#one)

Here is a list of all fields available for `.one()` in drizzle relations

```
const relations = defineRelations({ users, posts }, (r) => ({
posts: {
author: r.one.users({
from: r.posts.ownerId,
to: r.users.id,
optional: false,
      alias: 'custom_name',
where: {
verified: true,
}
}),
}
}))
```

- `author` key is a custom key that appears in the `posts` object when using Drizzle relational queries.
- `r.one.users` defines that `author` will be a single object from the `users` table rather than an array of objects.
- `from: r.posts.ownerId` specifies the table from which we are establishing a soft relation. In this case, the relation starts from the `ownerId` column in the `posts` table.
- `to: r.users.id` specifies the table to which we are establishing a soft relation. In this case, the relation points to the `id` column in the `users` table.
- `optional: false` at the type level makes the `author` key in the posts object `required`. This should be used when you are certain that this specific entity will always exist.
- `alias` is used to add a specific alias to relationships between tables. If you have multiple identical relationships between two tables, you should differentiate them using `alias`
- `where` condition can be used for polymorphic relations. It fetches relations based on a `where` statement. For example, in the case above, only `verified authors` will be retrieved. Learn more about polymorphic relations [here](https://orm.drizzle.team/docs/relations-schema-declaration#polymorphic-relations).

### `many()`[](https://orm.drizzle.team/docs/relations-v2#many)

Here is a list of all fields available for `.many()` in drizzle relations

```
const relations = defineRelations({ users, posts }, (r) => ({
users: {
feed: r.many.posts({
from: r.users.id,
to: r.posts.ownerId,
optional: false,
      alias: 'custom_name',
where: {
approved: true,
}
}),
}
}))
```

- `feed` key is a custom key that appears in the `users` object when using Drizzle relational queries.
- `r.many.posts` defines that `feed` will be an array of objects from the `posts` table rather than just an object
- `from: r.users.id` specifies the table from which we are establishing a soft relation. In this case, the relation starts from the `id` column in the `users` table.
- `to: r.posts.ownerId` specifies the table to which we are establishing a soft relation. In this case, the relation points to the `ownerId` column in the `posts` table.
- `optional: false` at the type level makes the `feed` key in the posts object `required`. This should be used when you are certain that this specific entity will always exist.
- `alias` is used to add a specific alias to relationships between tables. If you have multiple identical relationships between two tables, you should differentiate them using `alias`
- `where` condition can be used for polymorphic relations. It fetches relations based on a `where` statement. For example, in the case above, only `approved posts` will be retrieved. Learn more about polymorphic relations [here](https://orm.drizzle.team/docs/relations-schema-declaration#polymorphic-relations).

### One-to-one[](https://orm.drizzle.team/docs/relations-v2#one-to-one)

Drizzle ORM provides you an API to define `one-to-one` relations between tables with the `defineRelations` function.

An example of a `one-to-one` relation between users and users, where a user can invite another (this example uses a self reference):

```
import { pgTable, serial, text, boolean } from 'drizzle-orm/pg-core';
import { defineRelations } from 'drizzle-orm';

export const users = pgTable('users', {
id: integer().primaryKey(),
name: text(),
invitedBy: integer('invited_by'),
});

export const relations = defineRelations({ users }, (r) => ({
users: {
invitee: r.one.users({
from: r.users.invitedBy,
to: r.users.id,
})
}
}));
```

Another example would be a user having a profile information stored in separate table. In this case, because the foreign key is stored in the “profile_info” table, the user relation have neither fields or references. This tells Typescript that `user.profileInfo` is nullable:

```
import { pgTable, serial, text, integer, jsonb } from 'drizzle-orm/pg-core';
import { defineRelations } from 'drizzle-orm';

export const users = pgTable('users', {
id: integer().primaryKey(),
name: text(),
});

export const profileInfo = pgTable('profile_info', {
id: serial().primaryKey(),
userId: integer('user_id').references(() => users.id),
metadata: jsonb(),
});

export const relations = defineRelations({ users, profileInfo }, (r) => ({
users: {
profileInfo: r.one.profileInfo({
from: r.users.id,
to: r.profileInfo.userId,
})
}
}));

const user = await db.query.posts.findFirst({ with: { profileInfo: true } });
//____^? type { id: number, profileInfo: { ... } | null  }
```

### One-to-many[](https://orm.drizzle.team/docs/relations-v2#one-to-many)

Drizzle ORM provides you an API to define `one-to-many` relations between tables with `defineRelations` function.

Example of `one-to-many` relation between users and posts they’ve written:

```
import { pgTable, serial, text, integer } from 'drizzle-orm/pg-core';
import { defineRelations } from 'drizzle-orm';

export const users = pgTable('users', {
id: integer('id').primaryKey(),
name: text('name'),
});

export const posts = pgTable('posts', {
id: integer('id').primaryKey(),
content: text('content'),
authorId: integer('author_id'),
});

export const relations = defineRelations({ users, posts }, (r) => ({
  posts: {
    author: r.one.users({
      from: r.posts.authorId,
      to: r.users.id,
    }),
  },
  users: {
    posts: r.many.posts(),
  },
}));
```

Now lets add comments to the posts:

```
...

export const posts = pgTable('posts', {
id: integer('id').primaryKey(),
content: text('content'),
authorId: integer('author_id'),
});

export const comments = pgTable("comments", {
  id: integer().primaryKey(),
  text: text(),
  authorId: integer("author_id"),
  postId: integer("post_id"),
});

export const relations = defineRelations({ users, posts, comments }, (r) => ({
  posts: {
    author: r.one.users({
      from: r.posts.authorId,
      to: r.users.id,
    }),
    comments: r.many.comments(),
  },
  users: {
    posts: r.many.posts(),
  },
  comments: {
    post: r.one.posts({
      from: r.comments.postId,
      to: r.posts.id,
    }),
  },
}));
```

### Many-to-many[](https://orm.drizzle.team/docs/relations-v2#many-to-many)

Drizzle ORM provides you an API to define `many-to-many` relations between tables through so called `junction` or `join` tables, they have to be explicitly defined and store associations between related tables.

Example of `many-to-many` relation between users and groups we are using `through` to bypass junction table selection and directly select many `groups` for each `user`.

```
import { defineRelations } from 'drizzle-orm';
import { integer, pgTable, primaryKey, text } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: integer().primaryKey(),
  name: text(),
});

export const groups = pgTable('groups', {
  id: integer().primaryKey(),
  name: text(),
});

export const usersToGroups = pgTable(
  'users_to_groups',
  {
    userId: integer('user_id')
      .notNull()
      .references(() => users.id),
    groupId: integer('group_id')
      .notNull()
      .references(() => groups.id),
  },
  (t) => [primaryKey({ columns: [t.userId, t.groupId] })],
);

export const relations = defineRelations({ users, groups, usersToGroups },
  (r) => ({
    users: {
      groups: r.many.groups({
        from: r.users.id.through(r.usersToGroups.userId),
        to: r.groups.id.through(r.usersToGroups.groupId),
      }),
    },
    groups: {
      participants: r.many.users(),
    },
  })
);
```

**Query example:**

```
const res = await db.query.users.findMany({
  with: {
    groups: true
  },
});

// response type
type Response = {
  id: number;
  name: string | null;
  groups: {
    id: number;
    name: string | null;
  }[];
}[];
```

Relational Queries v1

Previously, you would need to query through a `junction` table and then map it out for every response

❌ You don’t need to do it now!

```
const response = await db._query.users.findMany({
with: {
usersToGroups: {
columns: {},
with: {
groups: true,
},
},
},
});

// response type
type Response = {
  id: number;
  name: string | null;
  usersToGroups: {
    groups: {
       id: number;
       name: string | null;
    }
  }[];
}[];
```

### Predefined filters[](https://orm.drizzle.team/docs/relations-v2#predefined-filters)

Predefined `where` statements in Drizzle’s relation definitions are a type of polymorphic relations implementation, but it’s not fully it. Essentially, they allow you to connect tables not only by selecting specific columns but also through custom `where` statements. Let’s look at some examples:

We can define a relation between `groups` and `users` so that when querying group’s users, we only retrieve those whose `verified` column is set to `true`

```
import { defineRelations } from "drizzle-orm";
import * as p from "drizzle-orm/pg-core";
import * as schema from './schema';

export const relations = defineRelations(schema,(r) => ({
    groups: {
      verifiedUsers: r.many.users({
        from: r.groups.id.through(r.usersToGroups.groupId),
        to: r.users.id.through(r.usersToGroups.userId),
        where: {
          verified: true,
        },
      }),
    },
  })
);

...

await db.query.groups.findMany({
    with: {
      verifiedUsers: true,
    },
});
```

IMPORTANT

You can only specify filters on the target (to) table. So in this example, the where clause will only include columns from the `users` table since we are establishing a relation **TO** users

```
export const relations = defineRelations(schema,(r) => ({
    groups: {
      verifiedUsers: r.many.users({
        from: r.groups.id.through(r.usersToGroups.groupId),
        to: r.users.id.through(r.usersToGroups.userId),
        where: {
          verified: true,
        },
      }),
    },
  })
);
```

### Relations Parts[](https://orm.drizzle.team/docs/relations-v2#relations-parts)

In a case you need to separate relations config into several parts you can use `defineRelationsPart` helpers

```
import { defineRelations, defineRelationsPart } from 'drizzle-orm';
import * as schema from "./schema";

export const relations = defineRelations(schema, (r) => ({
  users: {
    invitee: r.one.users({
      from: r.users.invitedBy,
      to: r.users.id,
    }),
    posts: r.many.posts(),
  }
}));

export const part = defineRelationsPart(schema, (r) => ({
  posts: {
    author: r.one.users({
      from: r.posts.authorId,
      to: r.users.id,
    }),
  }
}));
```

and then you can provide it to the db instance

```
const db = drizzle(process.env.DB_URL, { relations: { ...relations, ...part } })
```

IMPORTANT

There are a few rules you would need to follow to make sure it `defineRelationsParts` works as expected

**Rule 1**: If you specify reltions with parts, when passing it to drizzle db function you would need to specify it in the right order(main relations goes first)

```
// ✅
const db = drizzle(process.env.DB_URL, { relations: { ...relations, ...part } })

// ❌
const db = drizzle(process.env.DB_URL, { relations: { ...part, ...relations } })
```

Even if there will be no type or runtime error, this is how ”…” works with objects. As long as main relation recursively infer all tables names, so it can be available in autocomplete. Here is an example:

```
export const relations = defineRelations(schema, (r) => ({
  users: {
    invitee: r.one.users({
      from: r.users.invitedBy,
      to: r.users.id,
    }),
    posts: r.many.posts(),
  }
}));

export const part = defineRelationsPart(schema, (r) => ({
  posts: {
    author: r.one.users({
      from: r.posts.authorId,
      to: r.users.id,
    }),
  }
}));
```

Here `relations` and `part` can be represented and this object:

```
// relations
{
  "users": {"invitee": {...}, "posts": {...}},
  // added here, so all tables from schema will exist in autocomplete
  "posts": {}
}

// part
{
  "posts": {"author": {...}}
}
```

Having `{ ...relations, ...part }` will result in

```
{
  "users": {"invitee": {...}, "posts": {...}},
  "posts": {"author": {...}}
}
```

and having `{ ...relations, ...part }` will result in

```
{
  "users": {"invitee": {...}, "posts": {...}},
  // As you can see in the final object, posts relations information will be lost
  "posts": {}
}
```

**Rule 2**: You should have min relations, so drizzle can infer all of the table for autocomplete. If you want to have only parts, then one of your parts should be empty, like this:

```
export const mainPart = defineRelationsPart(schema);
```

In this case, all tables will be inferred correctly, and you’ll have complete information about your schema

### Performance[](https://orm.drizzle.team/docs/relations-v2#performance)

When working with relations in Drizzle ORM, especially in applications with significant data or complex queries, optimizing database performance is crucial.
Indexes play a vital role in speeding up data retrieval, particularly when querying related data. This section outlines recommended indexing strategies for each type of relationship defined using Drizzle ORM.

##### One-to-one Relationships[](https://orm.drizzle.team/docs/relations-v2#one-to-one-relationships)

In a one-to-one relationship, like the “user invites user” example or the “user has profile info” example, the key performance consideration is efficient joining of the related tables.

For optimal performance in one-to-one relationships, you should create an index on the foreign key column in the table that is being referenced (the “target” table in the relation).

When you query data with related one-to-one information, Drizzle performs a JOIN operation. An index on the foreign key column allows the database to quickly locate the related row in the target table, significantly speeding up the join process.

**Example:**

```
import * as p from 'drizzle-orm/pg-core';
import { defineRelations } from 'drizzle-orm';

export const users = p.pgTable('users', {
id: p.integer().primaryKey(),
name: p.text(),
});

export const profileInfo = p.pgTable('profile_info', {
id: p.integer().primaryKey(),
userId: p.integer('user_id').references(() => users.id),
metadata: p.jsonb(),
});

export const relations = defineRelations({ users, profileInfo }, (r) => ({
users: {
profileInfo: r.one.profileInfo({
from: r.users.id,
to: r.profileInfo.userId,
})
}
}));
```

To optimize queries fetching user data along with their profile information, you should create an index on the `userId` column in the `profile_info` table.

```
import * as p from 'drizzle-orm/pg-core';
import { defineRelations } from 'drizzle-orm';

export const users = p.pgTable('users', {
id: p.integer().primaryKey(),
name: p.text(),
});

export const profileInfo = pgTable('profile_info', {
id: p.integer().primaryKey(),
userId: p.integer('user_id').references(() => users.id),
metadata: p.jsonb(),
}, (table) => [
  p.index('profile_info_user_id_idx').on(table.userId)
]);

export const relations = defineRelations({ users, profileInfo }, (r) => ({
users: {
profileInfo: r.one.profileInfo({
from: r.users.id,
to: r.profileInfo.userId,
})
}
}));
```

```
CREATE INDEX idx_profile_info_user_id ON profile_info (user_id);
```

#### One-to-many Relationships[](https://orm.drizzle.team/docs/relations-v2#one-to-many-relationships)

Similar to one-to-one relationships, one-to-many relations benefit significantly from indexing to optimize join operations. Consider the “users and posts” example where one user can have many posts.

For one-to-many relationships, create an index on the foreign key column in the table that represents the “many” side of the relationship (the table with the foreign key referencing the “one” side).

When you fetch a user with their posts or posts with their authors, joins are performed. Indexing the foreign key (`authorId` in `posts` table) allows the database to efficiently retrieve all posts associated with a given user or quickly find the author of a post.

**Example:**

```
import * as p from "drizzle-orm/pg-core";
import { defineRelations } from 'drizzle-orm';

export const users = p.pgTable('users', {
id: p.integer().primaryKey(),
name: p.text(),
});

export const posts = p.pgTable('posts', {
id: p.integer().primaryKey(),
content: p.text(),
authorId: p.integer('author_id'),
});

export const relations = defineRelations({ users, posts }, (r) => ({
  posts: {
    author: r.one.users({
      from: r.posts.authorId,
      to: r.users.id,
    }),
  },
  users: {
    posts: r.many.posts(),
  },
}));
```

To optimize queries involving users and their posts, create an index on the `authorId` column in the `posts` table.

```
import * as p from "drizzle-orm/pg-core";
import { defineRelations } from 'drizzle-orm';

export const users = p.pgTable('users', {
id: p.integer().primaryKey(),
name: p.text(),
});

export const posts = p.pgTable('posts', {
id: p.integer().primaryKey(),
content: p.text(),
authorId: p.integer('author_id'),
}, (t) => [
  index('posts_author_id_idx').on(table.authorId)
]);

export const relations = defineRelations({ users, posts }, (r) => ({
  posts: {
    author: r.one.users({
      from: r.posts.authorId,
      to: r.users.id,
    }),
  },
  users: {
    posts: r.many.posts(),
  },
}));
```

```
CREATE INDEX idx_posts_author_id ON posts (author_id);
```

#### Many-to-many Relationships[](https://orm.drizzle.team/docs/relations-v2#many-to-many-relationships)

Many-to-many relationships, implemented using junction tables, require a slightly more nuanced indexing strategy to ensure optimal query performance. Consider the “users and groups” example with the `usersToGroups` junction table.

For many-to-many relationships, it is generally recommended to create the following indexes on the junction table:

1.  **Index on each foreign key column individually:** This optimizes queries that filter or join based on a single side of the relationship (e.g., finding all groups for a user OR all users in a group).
2.  **Composite index on both foreign key columns together:** This is crucial for efficiently resolving the many-to-many relationship itself. It speeds up queries that need to find the connections between both entities.

When querying many-to-many relations, especially when using `through` in Drizzle ORM, the database needs to efficiently navigate the junction table.

- Indexes on individual foreign key columns (`userId`, `groupId` in `usersToGroups`) help when you are querying from one side to find the other (e.g., “find groups for a user”).
- The composite index on `(userId, groupId)` in `usersToGroups` is particularly important for quickly finding all relationships defined in the junction table. This is used when Drizzle ORM resolves the `many-to-many` relation to fetch related entities.

**Example:**

In the “users and groups” example, the `usersToGroups` junction table connects `users` and `groups`.

```
import { defineRelations } from 'drizzle-orm';
import * as p from 'drizzle-orm/pg-core';

export const users = p.pgTable('users', {
  id: p.integer().primaryKey(),
  name: p.text(),
});

export const groups = p.pgTable('groups', {
  id: p.integer().primaryKey(),
  name: p.text(),
});

export const usersToGroups = p.pgTable(
  'users_to_groups',
  {
    userId: p.integer('user_id')
      .notNull()
      .references(() => users.id),
    groupId: p.integer('group_id')
      .notNull()
      .references(() => groups.id),
  },
  (t) => [p.primaryKey({ columns: [t.userId, t.groupId] })],
);

export const relations = defineRelations({ users, groups, usersToGroups },
  (r) => ({
    users: {
      groups: r.many.groups({
        from: r.users.id.through(r.usersToGroups.userId),
        to: r.groups.id.through(r.usersToGroups.groupId),
      }),
    },
    groups: {
      participants: r.many.users(),
    },
  })
);
```

To optimize queries for users and groups, create indexes on `usersToGroups` table as follows:

```
import { defineRelations } from 'drizzle-orm';
import * as p from 'drizzle-orm/pg-core';

export const users = p.pgTable('users', {
  id: p.integer().primaryKey(),
  name: p.text(),
});

export const groups = p.pgTable('groups', {
  id: p.integer().primaryKey(),
  name: p.text(),
});

export const usersToGroups = p.pgTable(
  'users_to_groups',
  {
    userId: p.integer('user_id')
      .notNull()
      .references(() => users.id),
    groupId: p.integer('group_id')
      .notNull()
      .references(() => groups.id),
  },
  (t) => [
    p.primaryKey({ columns: [t.userId, t.groupId] }),
    p.index('users_to_groups_user_id_idx').on(table.userId),
    p.index('users_to_groups_group_id_idx').on(table.groupId),
    p.index('users_to_groups_composite_idx').on(table.userId, table.groupId),
  ],
);

export const relations = defineRelations({ users, groups, usersToGroups },
  (r) => ({
    users: {
      groups: r.many.groups({
        from: r.users.id.through(r.usersToGroups.userId),
        to: r.groups.id.through(r.usersToGroups.groupId),
      }),
    },
    groups: {
      participants: r.many.users(),
    },
  })
);
```

```
CREATE INDEX idx_users_to_groups_user_id ON users_to_groups (user_id);
CREATE INDEX idx_users_to_groups_group_id ON users_to_groups (group_id);
CREATE INDEX idx_users_to_groups_composite ON users_to_groups (userId, groupId);
```

By applying these indexing strategies, you can significantly improve the performance of your Drizzle ORM applications when working with relational data, especially as your data volume grows and your queries become more complex. Remember to choose the indexes that best suit your specific query patterns and application needs.

### Foreign keys[](https://orm.drizzle.team/docs/relations-v2#foreign-keys)

You might’ve noticed that `relations` look similar to foreign keys — they even have a `references` property. So what’s the difference?

While foreign keys serve a similar purpose, defining relations between tables, they work on a different level compared to `relations`.

Foreign keys are a database level constraint, they are checked on every `insert`/`update`/`delete` operation and throw an error if a constraint is violated. On the other hand, `relations` are a higher level abstraction, they are used to define relations between tables on the application level only. They do not affect the database schema in any way and do not create foreign keys implicitly.

What this means is `relations` and foreign keys can be used together, but they are not dependent on each other. You can define `relations` without using foreign keys (and vice versa), which allows them to be used with databases that do not support foreign keys.

The following two examples will work exactly the same in terms of querying the data using Drizzle relational queries.

```
export const users = p.pgTable("users", {
  id: p.integer().primaryKey(),
  name: p.text(),
});

export const profileInfo = p.pgTable("profile_info", {
  id: p.integer().primaryKey(),
  userId: p.integer("user_id"),
  metadata: p.jsonb(),
});

export const relations = defineRelations({ users, profileInfo }, (r) => ({
  users: {
    profileInfo: r.one.profileInfo({
      from: r.users.id,
      to: r.profileInfo.userId,
    }),
  },
}));
```

### Disambiguating relations[](https://orm.drizzle.team/docs/relations-v2#disambiguating-relations)

Drizzle also provides the `alias` option as a way to disambiguate relations when you define multiple of them between the same two tables. For example, if you define a `posts` table that has the `author` and `reviewer` relations.

```
import { pgTable, integer, text } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

export const users = pgTable('users', {
id: integer('id').primaryKey(),
name: text('name'),
});

export const posts = pgTable('posts', {
id: integer('id').primaryKey(),
content: text('content'),
authorId: integer('author_id'),
reviewerId: integer('reviewer_id'),
});

export const relations = defineRelations({ users, posts }, (r) => ({
  users: {
    posts: r.many.posts({
      alias: "author",
    }),
    reviewedPosts: r.many.posts({
      alias: "reviewer",
    }),
  },
  posts: {
    author: r.one.users({
      from: r.posts.authorId,
      to: r.users.id,
      alias: "author",
    }),
    reviewer: r.one.users({
      from: r.posts.authorId,
      to: r.users.id,
      alias: "reviewer",
    }),
  },
}));
```

### Troubleshooting[](https://orm.drizzle.team/docs/relations-v2#troubleshooting)
