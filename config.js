/* Tudo o que muda sem mexer no resto do site. */
const CONFIG={
  whatsapp:'5511994981027', // número do Tonny com DDI e DDD, só dígitos
  pix:{chave:'+5511994981027',nome:'TONNY DA GAVEA',cidade:'RIO DE JANEIRO'}, // sem chave, a tela do Pix fica em modo demonstração
  leads:'',               // endereço que recebe o lead por POST (planilha, Supabase, automação)
  sinal:.3,               // parte paga na reserva
  horarios:['8h','9h','10h'],
  bloqueados:[],          // dias sem vaga: '2027-01-16'
};

/* Valores de referência. tiers = preço por pessoa com 1, 2, 3 ou mais. */
const TOURS={
  gavea:{t:'Pedra da Gávea',img:'img/feat.jpg',tiers:[350,280,230],priv:380,lvl:'Puxada',main:1},
  bonita:{t:'Pedra Bonita',img:'img/t_bonita.jpg',tiers:[120],lvl:'Leve',d:'Vista para a Gávea'},
  irmaos:{t:'Dois Irmãos',img:'img/t_irmaos.jpg',tiers:[130],lvl:'Leve',d:'Praia e cidade'},
  telegrafo:{t:'Pedra do Telégrafo',img:'img/t_telegrafo.jpg',tiers:[170],lvl:'Leve',d:'A foto famosa'},
  tijuca:{t:'Pico da Tijuca',img:'img/t_tijuca.jpg',tiers:[180],lvl:'Média',d:'Escadaria na pedra'},
  urca:{t:'Morro da Urca',img:'img/t_urca.jpg',tiers:[110],lvl:'Fácil',d:'Pão de Açúcar de perto'},
  barco:{t:'Passeio de barco',img:'img/t_barco.jpg',tiers:[250],lvl:'Parceiro',d:'Mar e orla do Rio',mar:1},
};
/* Transfer: por carro de até 4 pessoas, por trecho. */
const TRANSFER={nao:{t:'Vou por conta',i:'ok',v:0},hotel:{t:'Hotel ou hostel',i:'car',v:90},aero:{t:'Aeroporto',i:'plane',v:180}};
const EXTRAS={
  drone:{t:'Vídeo de drone',d:'Seu dia filmado do alto',v:150,i:'drone',img:'img/p_topo360.jpg'},
  fotos:{t:'Fotos do passeio',d:'Fotos tratadas no seu celular',v:60,i:'cam',img:'img/laje.jpg'},
};
/* Tonny em ação: vídeo tem v e img (capa); foto tem só img. */
const ACAO=[
  {v:'img/garoto.mp4',img:'img/p_garoto.jpg',t:'Na corda, um passo de cada vez.'},
  {v:'img/bebe.mp4',img:'img/p_bebe.jpg',t:'Cadeirinha conferida antes de subir.'},
  {img:'img/cliente.jpg',t:'Ele recebe, equipa e sobe junto.'},
];
