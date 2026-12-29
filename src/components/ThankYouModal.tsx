import { Heart, Instagram, MessageCircle } from 'lucide-react';
import { WHATSAPP_CONTACTS } from '../config';

export function ThankYouNotice() {
  return (
    <section className="mx-auto flex w-full max-w-2xl flex-1 items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
      <div className="w-full overflow-hidden rounded-3xl border border-[#FFF3A9]/40 bg-[#ECEAD9] shadow-2xl">
        {/* Imagen de agradecimiento */}
        <div className="p-3 pb-0 sm:p-4 sm:pb-0">
          <div className="overflow-hidden rounded-2xl border border-[#071A2F]/10 bg-[#071A2F] shadow-sm">
            <img
              src="/gracias-bazar.jpg"
              alt="Equipo del Bazar Navideño agradeciendo su apoyo"
              className="aspect-[16/10] w-full object-cover object-center"
            />
          </div>
        </div>

        {/* Contenido */}
        <div className="p-6 text-center sm:p-8 sm:pt-6">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#D90D0D] px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#FFF3A9] shadow-xs">
            <Heart className="h-3.5 w-3.5 fill-current" />
            <span>¡Bazar Navideño Finalizado!</span>
          </div>

          <h1 className="font-display mt-3.5 text-2xl font-bold text-[#071A2F] sm:text-3xl">
            ¡Muchas gracias por tu apoyo!
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-[#071A2F]/85 sm:text-base">
            El bazar ha llegado a su fin y el carrito ya está cerrado. Gracias
            de corazón a cada persona que compró, compartió y se sumó para
            apoyar el transporte de los jóvenes hacia el campamento 180.
          </p>

          <p className="mt-2.5 text-xs leading-relaxed text-[#071A2F]/70 sm:text-sm">
            Si tienes alguna consulta sobre tu pedido o entrega, escríbenos por
            WhatsApp o Instagram.
          </p>

          {/* Contactos rápidos */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            {WHATSAPP_CONTACTS.map((contact) => (
              <a
                key={contact.waNumber}
                href={`https://wa.me/${contact.waNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#2D6A4A]/25 bg-white px-3.5 py-2 text-xs font-semibold text-[#2D6A4A] transition hover:bg-[#2D6A4A] hover:text-white"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>{contact.name}</span>
              </a>
            ))}
          </div>

          {/* Instagram */}
          <div className="mt-5 flex justify-center">
            <a
              href="https://instagram.com/180comayagua"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#071A2F] px-6 py-3 text-sm font-bold text-[#FFF3A9] shadow-xs transition hover:bg-[#071A2F]/90"
            >
              <Instagram className="h-4 w-4" />
              <span>@180comayagua</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
