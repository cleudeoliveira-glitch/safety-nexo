// Número do WhatsApp do atendimento (com DDI e DDD, só dígitos). Troque na variável NEXT_PUBLIC_WHATSAPP_SUPORTE do Netlify.
export const NUMERO_WHATSAPP = (process.env.NEXT_PUBLIC_WHATSAPP_SUPORTE ?? '5562994343838').replace(/\D/g, '');

// Link que abre o WhatsApp com a mensagem já escrita. Nada é enviado sozinho: a pessoa decide se manda.
export const linkWhatsApp = (mensagem: string) => `https://wa.me/${NUMERO_WHATSAPP}?text=${encodeURIComponent(mensagem)}`;

// Mensagens prontas do atendimento da página inicial (pedido de 15/12).
export const MENSAGENS = {
  conhecer: 'Olá, Cleude! Conheci o Safety Nexo pelo site e gostaria de entender melhor como funciona.',
  planos: 'Olá! Gostaria de saber qual plano do Safety Nexo atende melhor à minha empresa ou consultoria.',
  suporte: 'Olá! Já sou cliente do Safety Nexo e preciso de suporte.',
  cleude: 'Olá, Cleude! Gostaria de conversar com você sobre o Safety Nexo.',
};
