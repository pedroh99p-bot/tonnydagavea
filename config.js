/* Tudo o que muda sem mexer no resto do site. */
const CONFIG={
  whatsapp:'5511994981027', // número do Tonny com DDI e DDD, só dígitos
  pix:{chave:'',nome:'TONNY DA GAVEA',cidade:'RIO DE JANEIRO'}, // sem chave: QR Code simulado, não cobra nada
  leads:'',               // endereço que recebe o lead por POST; o painel preenche sozinho
  eventos:'',             // endereço que recebe as visitas; o painel preenche sozinho
  hero:['img/hero.mp4','img/hero_pc.mp4'], // vídeo da abertura: [celular, computador]; vazio = só a foto
  sinal:.3,               // parte paga na reserva
  horarios:['8h','9h','10h'],
  bloqueados:[],          // dias sem vaga: '2027-01-16'
};

/* Valores de referência. tiers = preço por pessoa com 1, 2, 3 ou mais. capa = foto do cartão.
   fotos = prévia do passeio: [arquivo em img/ com g_ na frente, ou caminho completo, legenda, vídeo se tiver].
   horas = saídas que só esse passeio tem. selo = etiqueta em cima da foto do cartão.
   esf (esforço) e alt (altura) vão de 0 a 4; bom = para que serve: foto, desafio, mata, leve.
   Os três só mudam a ordem da lista quando a pessoa pede ajuda para escolher. */
const TOURS={
  gavea:{t:'Pedra da Gávea',capa:'img/c_gavea.webp',tiers:[350,280,230],priv:380,lvl:'Trilha puxada, com escalada',d:'O topo mais famoso do Rio, com vista em 360°.',main:1,esf:4,alt:4,bom:['foto','desafio','mata'],
    fotos:[['gavea1','O rosto da Pedra, de frente'],['gavea2','Na escalada, sempre na corda'],['gavea3','A borda do topo, com o mar embaixo'],['gavea4','A laje onde todo mundo para'],['gavea5','A vista para a Barra']]},
  bonita:{t:'Pedra Bonita',capa:'img/c_bonita.webp',tiers:[120],lvl:'Trilha leve',d:'A Gávea inteira bem na sua frente.',esf:1,alt:1,bom:['foto','leve'],
    fotos:[['bonita1','A Gávea acima das nuvens'],['bonita2','A Gávea e a praia de São Conrado'],['bonita3','São Conrado vista de cima'],['bonita4','Asa-delta e parapente saem dali']]},
  irmaos:{t:'Dois Irmãos',capa:'img/c_irmaos.webp',tiers:[130],lvl:'Trilha leve',d:'Ipanema e Leblon aos seus pés.',esf:1,alt:2,bom:['foto'],horas:['Nascer do sol'],selo:'Nascer do sol',
    fotos:[['img/p_sol3.webp','O sol saindo do mar','img/sol3.mp4'],['img/p_sol4.webp','Da Lagoa ao Cristo, logo cedo','img/sol4.mp4'],['img/p_sol2.webp','O céu clareando sobre Ipanema','img/sol2.mp4'],['img/p_sol1.webp','A cidade ainda acesa','img/sol1.mp4'],['img/p_sol5.webp','O primeiro sol na pedra','img/sol5.mp4'],['irmaos1','Os Dois Irmãos vistos do mar'],['irmaos2','Leblon, o morro e a Gávea'],['irmaos3','Ipanema vista lá de cima']]},
  telegrafo:{t:'Pedra do Telégrafo',capa:'img/c_telegrafo.webp',tiers:[170],lvl:'Trilha leve',d:'A famosa foto na beira do abismo.',esf:1,alt:1,bom:['foto'],
    fotos:[['telegrafo1','A foto que todo mundo quer'],['telegrafo2','A pedra famosa'],['telegrafo3','As praias selvagens de Guaratiba']]},
  tijuca:{t:'Pico da Tijuca',capa:'img/c_tijuca.webp',tiers:[180],lvl:'Trilha média',d:'Mata fechada e escadaria na pedra.',esf:2,alt:2,bom:['desafio','mata'],
    fotos:[['tijuca1','A escadaria cortada na pedra'],['tijuca2','O último trecho da subida'],['tijuca3','O Rio e a Baía de Guanabara']]},
  urca:{t:'Morro da Urca',capa:'img/c_urca.webp',tiers:[110],lvl:'Trilha fácil',d:'Vista para a Baía, do lado do bondinho.',esf:1,alt:1,bom:['mata','leve'],
    fotos:[['urca1','O bondinho sobre Botafogo'],['urca2','Pão de Açúcar e Morro da Urca'],['urca3','A Praia Vermelha lá embaixo']]},
  barco:{t:'Passeio de barco',capa:'img/c_barco.webp',tiers:[250],lvl:'Sem trilha',d:'O Rio visto do mar.',mar:1,esf:0,alt:0,bom:['leve'],
    fotos:[['barco1','Pão de Açúcar visto da água'],['barco2','Mar aberto e a costa do Rio'],['barco3','Enseada de Botafogo'],['barco4','O Cristo no fim da tarde']]},
};
/* Quem fez as fotos que não são do Tonny: [onde aparece, autor, licença, endereço] */
const CREDITOS=[
  ['Pedra Bonita','Avelludo','CC BY-SA 4.0','https://commons.wikimedia.org/wiki/File:Pedra_da_G%C3%A1vea_(2022-12-11)_02.jpg'],
  ['Pedra Bonita','Diego Baravelli','CC BY-SA 4.0','https://commons.wikimedia.org/wiki/File:Pedra_Bonita_by_diego_Baravelli.jpg'],
  ['Pedra Bonita','Mcalvet','CC BY-SA 3.0','https://commons.wikimedia.org/wiki/File:PedraBonita.jpg'],
  ['Dois Irmãos','Arne Müseler','CC BY-SA 3.0 DE','https://commons.wikimedia.org/wiki/File:Morro_Dois_Irm%C3%A3os_rio.jpg'],
  ['Dois Irmãos','Chensiyuan','CC BY-SA 4.0','https://commons.wikimedia.org/wiki/File:1_leblon_aerial_2014.jpg'],
  ['Dois Irmãos','Wilfredo Rodríguez','CC0','https://commons.wikimedia.org/wiki/File:Ipanema_and_Leblon_as_seen_from_Morro_Dois_Irm%C3%A3os,_with_Lagoa_and_Cantagalo_in_the_background,_Rio_de_Janeiro,_Brazil.jpg'],
  ['Pedra do Telégrafo','Jefferson Vieira de Melo','CC BY-SA 4.0','https://commons.wikimedia.org/wiki/File:P_20160328_110215.jpg'],
  ['Pedra do Telégrafo','Gian Cornachini','CC BY 2.0','https://www.flickr.com/photos/giancornachini/25184427001/'],
  ['Pedra do Telégrafo','Gian Cornachini','CC BY 2.0','https://www.flickr.com/photos/giancornachini/25251284846/'],
  ['Pico da Tijuca','Halley Pacheco de Oliveira','CC BY-SA 3.0','https://commons.wikimedia.org/wiki/File:Escadaria_do_Pico_da_Tijuca.jpg'],
  ['Pico da Tijuca','Paulo Cattelan','CC BY-SA 4.0','https://commons.wikimedia.org/wiki/File:Parque_Nacional_da_Tijuca_Paulo_Cattelan_(05).jpg'],
  ['Pico da Tijuca','Paulo Cattelan','CC BY-SA 4.0','https://commons.wikimedia.org/wiki/File:Parque_Nacional_da_Tijuca_Paulo_Cattelan_(02).jpg'],
  ['Morro da Urca','Wilfredo Rodríguez','CC0','https://commons.wikimedia.org/wiki/File:Cable_car_over_Rio_de_Janeiro,_Brazil.jpg'],
  ['Morro da Urca','José Carlos B Fialho','CC BY-SA 3.0','https://commons.wikimedia.org/wiki/File:Enseada_de_Botafogo_-_P%C3%A3o_de_A%C3%A7ucar_-_Morro_da_Urca.jpg'],
];
/* Transporte: valor por carro e por trecho. "x" = quantos trechos. */
const TRANSPORTE={valor:90,lugares:4};
const CARRO={nao:{x:0},volta:{t:'Ida e volta',x:2},ida:{t:'Só a ida',x:1}};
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
