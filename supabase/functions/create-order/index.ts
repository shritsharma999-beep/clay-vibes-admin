import {
  createServiceClient,
  getCorsHeaders,
  isRateLimited,
  jsonResponse,
} from '../_shared/security.ts';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isPaymentMethod(value: unknown): value is 'upi' | 'card' | 'cod' {
  return value === 'upi' || value === 'card' || value === 'cod';
}

Deno.serve(async (request: Request) => {
  let corsHeaders: Record<string, string>;
  try {
    const headers = getCorsHeaders(request);
    if (!headers) return new Response('Forbidden', { status: 403 });
    corsHeaders = headers;
  } catch (error) {
    console.error(error);
    return new Response('Order service is not configured.', { status: 503 });
  }

  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405, corsHeaders);
  }

  try {
    const client = createServiceClient();
    if (await isRateLimited(client, request, 'create-order', 5)) {
      return jsonResponse(
        { error: 'Too many order attempts. Please wait a minute and try again.' },
        429,
        corsHeaders
      );
    }

    const rawBody = await request.text();
    if (rawBody.length > 16_000) {
      return jsonResponse({ error: 'Order request is too large.' }, 413, corsHeaders);
    }
    let body: unknown;
    try {
      body = JSON.parse(rawBody);
    } catch {
      return jsonResponse({ error: 'Invalid order request.' }, 400, corsHeaders);
    }

    if (!isRecord(body) || !isRecord(body.customer) || !Array.isArray(body.items)) {
      return jsonResponse({ error: 'Invalid order request.' }, 400, corsHeaders);
    }

    const customer = body.customer;
    const fullName = typeof customer.fullName === 'string' ? customer.fullName.trim() : '';
    const phone = typeof customer.phone === 'string' ? customer.phone.trim() : '';
    const email = typeof customer.email === 'string' ? customer.email.trim() : '';
    const address = typeof customer.address === 'string' ? customer.address.trim() : '';
    const city = typeof customer.city === 'string' ? customer.city.trim() : '';
    const postalCode =
      typeof customer.postalCode === 'string' ? customer.postalCode.trim() : '';
    const paymentMethod = customer.paymentMethod;
    const phoneDigits = phone.replace(/\D/g, '');

    if (
      fullName.length < 2 ||
      fullName.length > 120 ||
      phoneDigits.length < 10 ||
      phoneDigits.length > 13 ||
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      address.length < 8 ||
      address.length > 300 ||
      city.length < 2 ||
      city.length > 100 ||
      !/^\d{6}$/.test(postalCode) ||
      !isPaymentMethod(paymentMethod) ||
      body.items.length < 1 ||
      body.items.length > 20
    ) {
      return jsonResponse({ error: 'Please check the order details and try again.' }, 400, corsHeaders);
    }

    const items: Array<{
      productId: string;
      quantity: number;
      selectedColor?: string;
    }> = [];
    for (const candidate of body.items) {
      if (!isRecord(candidate)) {
        return jsonResponse({ error: 'Invalid cart item.' }, 400, corsHeaders);
      }
      const productId =
        typeof candidate.productId === 'string' ? candidate.productId.trim() : '';
      const quantity = candidate.quantity;
      const selectedColor =
        typeof candidate.selectedColor === 'string'
          ? candidate.selectedColor.trim()
          : undefined;
      if (
        !productId ||
        productId.length > 120 ||
        typeof quantity !== 'number' ||
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > 10 ||
        (selectedColor !== undefined && selectedColor.length > 80)
      ) {
        return jsonResponse({ error: 'Invalid cart item.' }, 400, corsHeaders);
      }
      items.push({ productId, quantity, selectedColor });
    }

    const { data, error } = await client.rpc('create_guest_order', {
      p_customer_name: fullName,
      p_phone: phoneDigits,
      p_email: email,
      p_address: address,
      p_city: city,
      p_postal_code: postalCode,
      p_payment_method: paymentMethod,
      p_items: items,
    });

    if (error) {
      const conflictMessages = [
        'unavailable',
        'insufficient stock',
        'Choose a product color',
      ];
      const message = conflictMessages.find((candidate) =>
        error.message.toLowerCase().includes(candidate.toLowerCase())
      );
      if (message) {
        return jsonResponse(
          { error: 'An item in your cart is no longer available in that quantity or color.' },
          409,
          corsHeaders
        );
      }
      console.error('Order creation failed:', error.message);
      return jsonResponse(
        { error: 'We could not submit your order. Please try again later.' },
        500,
        corsHeaders
      );
    }

    return jsonResponse({ order: data }, 201, corsHeaders);
  } catch (error) {
    console.error('Order service error:', error);
    return jsonResponse(
      { error: 'We could not submit your order. Please try again later.' },
      503,
      corsHeaders
    );
  }
});
