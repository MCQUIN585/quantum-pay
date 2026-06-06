require('dotenv').config();
const express = require('express');
const cors = require('cors');
const fetch = require('node-fetch');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

const API_KEY = process.env.NOWPAYMENTS_API_KEY;
const BASE_URL = 'https://api.nowpayments.io/v1';

// Создание платежа
app.post('/api/create-payment', async (req, res) => {
  try {
    const { amount, description } = req.body;

    if (!amount || isNaN(amount) || amount <= 0) {
      return res.status(400).json({ error: 'Некорректная сумма' });
    }

    const response = await fetch(`${BASE_URL}/payment`, {
      method: 'POST',
      headers: {
        'x-api-key': API_KEY,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        price_amount: parseFloat(amount),
        price_currency: 'usd',
        pay_currency: 'usdttrc20',
        order_id: 'order_' + Date.now(),
        order_description: description || 'Оплата через QuantumPay'
      })
    });

    const data = await response.json();

    if (data.payment_id) {
      res.json({
        payment_id: data.payment_id,
        pay_address: data.pay_address,
        pay_amount: data.pay_amount,
        status: data.payment_status
      });
    } else {
      res.status(500).json({ error: 'Ошибка создания платежа', details: data });
    }

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Внутренняя ошибка сервера' });
  }
});

// Проверка статуса платежа
app.get('/api/payment-status/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const response = await fetch(`${BASE_URL}/payment/${id}`, {
      headers: { 'x-api-key': API_KEY }
    });

    const data = await response.json();

    res.json({
      payment_id: data.payment_id,
      status: data.payment_status,
      pay_amount: data.pay_amount,
      actually_paid: data.actually_paid
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка проверки статуса' });
  }
});

// Webhook от NOWPayments (настройте URL в личном кабинете)
app.post('/api/webhook', (req, res) => {
  const payment = req.body;
  console.log('Webhook получен:', payment);

  // Здесь обработайте статус: обновите БД, отправьте email и т.д.
  if (payment.payment_status === 'finished') {
    console.log(`✅ Платёж ${payment.payment_id} завершён! Сумма: ${payment.actually_paid} USDT`);
  }

  res.sendStatus(200);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`✅ QuantumPay сервер запущен на http://localhost:${PORT}`);
});
