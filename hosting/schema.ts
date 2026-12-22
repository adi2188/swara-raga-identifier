import {sql} from 'drizzle-orm'
import {sqliteTable,text,integer} from 'drizzle-orm/sqlite-core'
export const feedback=sqliteTable('feedback',{
 id:text().primaryKey(),
 predicted:text().notNull(),
 actual:text().notNull(),
 mode:text().notNull(),
 tonic:text().notNull(),
 confidence:integer(),
 model:text().notNull(),
 created:text().notNull().default(sql`(CURRENT_TIMESTAMP)`)
})
