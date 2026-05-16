import { pgTable, text, timestamp, integer, uuid, jsonb } from 'drizzle-orm/pg-core';

export const datasets = pgTable('datasets', {
  id: uuid('id').defaultRandom().primaryKey(),
  filename: text('filename').notNull(),
  rowCount: integer('row_count').notNull().default(0),
  status: text('status').notNull().default('processing'), // processing, completed, failed
  uploadTime: timestamp('upload_time').defaultNow().notNull(),
});

export const rawData = pgTable('raw_data', {
  id: uuid('id').defaultRandom().primaryKey(),
  datasetId: uuid('dataset_id').references(() => datasets.id).notNull(),
  data: jsonb('data').notNull(),
});

export const cleansedData = pgTable('cleansed_data', {
  id: uuid('id').defaultRandom().primaryKey(),
  datasetId: uuid('dataset_id').references(() => datasets.id).notNull(),
  data: jsonb('data').notNull(),
});
