import { Client } from 'pg';

const connectionString = 'postgresql://postgres:postgres@localhost:5432/ai_financial_twin';

const client = new Client({
  connectionString,
});

async function run() {
  try {
    await client.connect();
    console.log('Connected');

    // Пример: получить первые строки из таблицы
    const result = await client.query(`
      SELECT *
      FROM bank.transactions_local
      LIMIT 5;
    `);

    console.log('Rows:');
    console.log(result.rows);

    await client.end();
    console.log('Done');
  } catch (error) {
    console.error('Error:', error);
  }
}

run();