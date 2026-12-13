import { describe, it, expect } from 'vitest';
import { whatsappLink, WHATSAPP_NUMBER } from '../../src/core/config.js';

describe('WhatsApp link', () => {
  it("goes to the owner's number", () => {
    expect(WHATSAPP_NUMBER).toBe('601139603616');
    expect(whatsappLink('Hi Kiddora')).toBe('https://wa.me/601139603616?text=Hi%20Kiddora');
  });
});
