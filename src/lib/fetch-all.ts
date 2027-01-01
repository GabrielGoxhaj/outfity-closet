type Page<Row> = { data: Row[] | null; error: Error | null; count: number | null };

/** Reads every row of a query, however many the server returns at a time. */
export async function fetchAll<Row>(
  page: (from: number, to: number) => PromiseLike<Page<Row>>,
  size = 500,
): Promise<Row[]> {
  const rows: Row[] = [];
  for (;;) {
    const { data, error, count } = await page(rows.length, rows.length + size - 1);
    if (error) throw error;
    rows.push(...(data ?? []));
    if (!data?.length || rows.length >= (count ?? 0)) return rows;
  }
}
