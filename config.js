/* Tudo o que muda sem mexer no resto do site. */
const CONFIG={
  whatsapp:'5511994981027', // número do Tonny com DDI e DDD, só dígitos
  pix:{chave:'',nome:'TONNY DA GAVEA',cidade:'RIO DE JANEIRO'}, // sem chave: QR Code simulado, não cobra nada
  leads:'',               // endereço que recebe o lead por POST (planilha, Supabase, automação)
  sinal:.3,               // parte paga na reserva
  horarios:['8h','9h','10h'],
  bloqueados:[],          // dias sem vaga: '2027-01-16'
};

/* Valores de referência. tiers = preço por pessoa com 1, 2, 3 ou mais.
   esf (esforço) e alt (altura) vão de 0 a 4; bom = para que serve: foto, desafio, mata, leve.
   Os três só mudam a ordem da lista quando a pessoa pede ajuda para escolher. */
const TOURS={
  gavea:{t:'Pedra da Gávea',img:'img/feat.webp',tiers:[350,280,230],priv:380,lvl:'Puxada',d:'Escalada e topo em 360°',main:1,esf:4,alt:4,bom:['foto','desafio','mata']},
  bonita:{t:'Pedra Bonita',img:'img/t_bonita.webp',tiers:[120],lvl:'Leve',d:'Vista para a Gávea',esf:1,alt:1,bom:['foto','leve']},
  irmaos:{t:'Dois Irmãos',img:'img/t_irmaos.webp',tiers:[130],lvl:'Leve',d:'Praia e cidade',esf:1,alt:2,bom:['foto']},
  telegrafo:{t:'Pedra do Telégrafo',img:'img/t_telegrafo.webp',tiers:[170],lvl:'Leve',d:'A foto famosa',esf:1,alt:1,bom:['foto']},
  tijuca:{t:'Pico da Tijuca',img:'img/t_tijuca.webp',tiers:[180],lvl:'Média',d:'Escadaria na pedra',esf:2,alt:2,bom:['desafio','mata']},
  urca:{t:'Morro da Urca',img:'img/t_urca.webp',tiers:[110],lvl:'Fácil',d:'Pão de Açúcar de perto',esf:1,alt:1,bom:['mata','leve']},
  barco:{t:'Passeio de barco',img:'img/t_barco.webp',tiers:[250],lvl:'Sem trilha',d:'Mar e orla do Rio',mar:1,esf:0,alt:0,bom:['leve']},
};
/* Transporte: valor por carro e por trecho. "x" = quantos trechos. */
const TRANSPORTE={valor:90,lugares:4};
const CARRO={
  nao:{t:'Não preciso',d:'Encontro o Tonny no início da trilha.',i:'boot',x:0},
  volta:{t:'Sim, ida e volta',d:'Um carro busca você, leva até o início da trilha e traz de volta.',i:'car',x:2},
  ida:{t:'Sim, só a ida',d:'Um carro busca você e leva até o início da trilha.',i:'pin',x:1},
};
const EXTRAS={
  drone:{t:'Vídeo de drone',d:'O seu dia filmado do alto',v:150,i:'drone',img:'img/t_drone.webp'},
  fotos:{t:'Fotos do passeio',d:'Fotos tratadas, direto no seu celular',v:60,i:'cam',img:'img/t_fotos.webp'},
};
/* Tonny em ação: vídeo tem v e img (capa); foto tem só img. */
const ACAO=[
  {v:'img/garoto.mp4',img:'img/p_garoto.webp',t:'Na corda, um passo de cada vez.'},
  {v:'img/bebe.mp4',img:'img/p_bebe.webp',t:'Cadeirinha conferida antes de subir.'},
  {img:'img/cliente.webp',t:'Ele recebe, equipa e sobe junto.'},
];
