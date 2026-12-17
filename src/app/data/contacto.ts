/**
 * Número de WhatsApp con indicativo (57 = Colombia), sin "+" ni espacios.
 * PRUEBA: es el número personal del dueño del proyecto; cambiarlo por el de la tienda antes de publicar.
 * Si se deja vacío, los botones llevan a la sección de contacto y el botón flotante no aparece.
 */
export const WHATSAPP_NUMERO: string = '573102838498';

export function enlaceWhatsApp(mensaje: string): string {
  if (!WHATSAPP_NUMERO) {
    return '#contacto';
  }
  return `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(mensaje)}`;
}
