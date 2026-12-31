// Tudo sobre a fundadora num lugar só: a apresentação na página inicial e a personagem do atendimento.
// Pedido de 15/12 (itens 9 e 10 da avaliação). Nada aqui é inventado: o texto é o que a Cleude mandou.
//
// O que falta o Rodrigo mandar (enquanto não vem, nada aparece vazio no site):
// 1. FOTO: a foto profissional original da Cleude. Salvar em apps/web/public/vitrine/fundadora.webp e trocar `foto` abaixo.
//    Não usar foto de outra pessoa nem mexer no rosto.
// 2. PERSONAGEM: a imagem da personagem (Cleude em 3D, capacete branco com a logo, fundo transparente).
//    Salvar em apps/web/public/vitrine/personagem-cleude.webp e trocar `personagem` abaixo.
//    Sem ela, o botão do atendimento usa um ícone com as cores da marca.
// 3. Confirmar os anos de experiência ("mais de 14 anos"). A seção da fundadora só vai ao ar com `publicar: true`.

export const FUNDADORA = {
  publicar: false, // só ligar depois que o Rodrigo confirmar os anos de experiência (e, de preferência, mandar a foto)
  foto: '', // ex.: '/vitrine/fundadora.webp'
  personagem: '', // ex.: '/vitrine/personagem-cleude.webp'
  nome: 'Cleude de Oliveira Silva Soares',
  cargo: 'Engenheira Ambiental | Engenheira de Segurança do Trabalho | Fundadora do Safety Nexo',
  titulo: 'Quem está por trás do Safety Nexo?',
  subtitulo: 'De quem vive a segurança do trabalho para quem faz a segurança acontecer.',
  texto: [
    'Com mais de 14 anos de experiência na área de Segurança do Trabalho, vivenciei de perto os desafios da gestão de SST em diferentes segmentos, como mineração, construção civil, logística, indústria e setor elétrico.',
    'Ao longo dessa trajetória, percebi quanto tempo os profissionais dedicam a processos burocráticos, preenchimentos repetitivos e controles descentralizados.',
    'Foi dessa experiência que nasceu o Safety Nexo, desenvolvido para simplificar processos, integrar a gestão às atividades de campo e proporcionar mais eficiência aos profissionais que dedicam seu trabalho à prevenção.',
    'Minha missão é tornar a gestão de SST mais prática, acessível e humanizada.',
  ],
  frase: 'Porque segurança não é só uma norma, é cuidado com pessoas.',
  assinatura: 'Cleude Soares',
  assinaturaCargo: 'Fundadora do Safety Nexo',
};
