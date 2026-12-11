const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('Iniciando semeadura do banco de dados (PRODUÇÃO)...');

  // 1. Criar Setores
  const setorTI = await prisma.setor.upsert({
    where: { nome: 'TI' },
    update: {},
    create: { nome: 'TI' },
  });

  const setorAlmoxarifado = await prisma.setor.upsert({
    where: { nome: 'Almoxarifado' },
    update: {},
    create: { nome: 'Almoxarifado' },
  });

  console.log('Setores criados/verificados.');

  // 2. Criar Usuários
  
  // Usuário Admin
  await prisma.usuario.upsert({
    where: { login: 'admin' },
    update: { isSistema: true },
    create: {
      nome: 'Administrador Geral',
      login: 'admin',
      senha: 'admin',
      isAdmin: true,
      isSistema: true,
    },
  });

  // Usuário TI
  await prisma.usuario.upsert({
    where: { login: 'ti' },
    update: { isSistema: true },
    create: {
      nome: 'Equipe de TI',
      login: 'ti',
      senha: 'ti', 
      isAdmin: false,
      isSistema: true,
      setores: {
        connect: [{ id: setorAlmoxarifado.id }, { id: setorTI.id }]
      }
    },
  });

  // Usuário Rafael Valle
  await prisma.usuario.upsert({
    where: { login: 'rafael.valle' },
    update: { isSistema: true },
    create: {
      nome: 'Rafael Valle',
      login: 'rafael.valle',
      senha: 'mudar123',
      isAdmin: false,
      isSistema: true,
      setores: {
        connect: [{ id: setorAlmoxarifado.id }]
      }
    },
  });

  // Usuário Admilson Martins
  await prisma.usuario.upsert({
    where: { login: 'admilson.martins' },
    update: { isSistema: true },
    create: {
      nome: 'Admilson Martins',
      login: 'admilson.martins',
      senha: 'mudar123',
      isAdmin: false,
      isSistema: true,
      setores: {
        connect: [{ id: setorAlmoxarifado.id }]
      }
    },
  });

  console.log('Usuários criados.');

  // 3. Criar Equipamentos de TI (Almoxarifado TI)
  const equipamentosTI = [
    { nome: 'Toner TW2370/Pro Resolution', qtd: 20 },
    { nome: 'Toner TN2370/Fast Print', qtd: 8 },
    { nome: 'Tinta Azul EPSON 544', qtd: 3 },
    { nome: 'Tinta Amarelo EPSON 544', qtd: 3 },
    { nome: 'Tinta Magenta EPSON 544', qtd: 3 },
    { nome: 'Toner 285/435/436', qtd: 6 },
    { nome: 'Toner Hp258a', qtd: 4 },
    { nome: 'Toner 435A/436A/285A/278', qtd: 10 },
    { nome: 'Toner TN 3382', qtd: 8 },
    { nome: 'Toner TN 1060 Brother', qtd: 14 },
    { nome: 'Toner CE285A', qtd: 3 },
    { nome: 'Toner TN 580', qtd: 8 },
    { nome: 'Switch Painel 24 portas (seclan)', qtd: 1 },
    { nome: 'Switch 24 portas PixeltI', qtd: 1 },
    { nome: 'DVR Intelbras 8 portas', qtd: 1 },
    { nome: 'Toner Brother TN3332', qtd: 1 },
    { nome: 'Switch TP-Link 24 portas', qtd: 1 },
    { nome: 'Toner P2500NW', qtd: 2 },
    { nome: 'Mouse exbom novo', qtd: 2 },
    { nome: 'Mouse exbom antigo', qtd: 1 },
    { nome: 'Rot. wifi TP Link AC750', qtd: 2 },
    { nome: 'Rot. wifi TP Link TL-WR840N', qtd: 1 },
    { nome: 'Switch Knup 8 portas', qtd: 3 },
    { nome: 'Rot. wifi Knup RW403/G', qtd: 2 },
    { nome: 'Rot. wifi Tenda N300', qtd: 1 },
    { nome: 'HD externo WD 1TB', qtd: 2 },
    { nome: 'Teclado Genérico', qtd: 7 },
    { nome: 'Filtro de linha Genérico', qtd: 5 },
    { nome: 'Mousepad RA 203D', qtd: 7 },
    { nome: 'Bateria CR2032', qtd: 7 },
    { nome: 'Placa Mãe A320M', qtd: 1 },
    { nome: 'Conversor Genérico VGA-HDMI', qtd: 1 },
    { nome: 'Estabilizador Genérico', qtd: 2 },
  ];

  for (const item of equipamentosTI) {
    const existe = await prisma.ferramenta.findFirst({
      where: { nome: item.nome }
    });

    if (existe) {
      await prisma.ferramenta.update({
        where: { id: existe.id },
        data: {
          quantidadeTotal: item.qtd,
          qtdDisponivel: item.qtd,
        }
      });
    } else {
      await prisma.ferramenta.create({
        data: {
          nome: item.nome,
          quantidadeTotal: item.qtd,
          qtdDisponivel: item.qtd,
          categoria: 'Informática',
          setorId: setorTI.id
        }
      });
    }
  }

  console.log('Equipamentos de TI cadastrados.');

  // 4. Criar Nota Fiscal de exemplo (DANFE Comercial Terra Ltda / Empenho 2137/2026)
  const usuarioAdmin = await prisma.usuario.findFirst({ where: { login: 'admin' } });

  const notaExiste = await prisma.notaFiscal.findFirst({
    where: { numeroNota: '50201' }
  });

  if (!notaExiste && usuarioAdmin) {
    await prisma.notaFiscal.create({
      data: {
        numeroNota: '50201',
        serie: '1',
        chaveAcesso: '31260708659585000168550010000050201129839992',
        fornecedor: 'Comercial Terra Ltda',
        cnpjFornecedor: '08.659.585/0001-68',
        numeroEmpenho: '2.137/2026',
        dataEmissao: new Date('2026-07-06T00:00:00.000Z'),
        dataRecebimento: new Date('2026-07-06T15:10:53.000Z'),
        valorTotal: 685.70,
        status: 'RECEBIDO',
        observacoes: 'Já chegou - Conforme anotação na DANFE. Material de expediente e festa junina.',
        usuarioRegistroId: usuarioAdmin.id,
        itens: {
          create: [
            { codigoProduto: '6785', descricao: 'BANDEIRINHAS FESTA JUNINA CORES VARIADAS PACOTE COM CORDAO DE 10 METROS', unidade: 'PC', quantidade: 50, valorUnitario: 4.91, valorTotal: 245.50 },
            { codigoProduto: 'JPS03', descricao: 'CLIPS METALICO N 3/0 CAIXA COM 500G - CLIPSTOP', unidade: 'CX', quantidade: 1, valorUnitario: 9.20, valorTotal: 9.20 },
            { codigoProduto: '9', descricao: 'COLA BRANCA ESCOLAR 1KG', unidade: 'UND', quantidade: 1, valorUnitario: 8.40, valorTotal: 8.40 },
            { codigoProduto: 'I14', descricao: 'COLA DE SILICONE LIQUIDA LEOARTE', unidade: 'UND', quantidade: 10, valorUnitario: 6.80, valorTotal: 68.00 },
            { codigoProduto: 'LA1L', descricao: 'COLA TRANSPARENTE PARA EVA / ISOPOR 90G PIRATININGA', unidade: 'UN', quantidade: 12, valorUnitario: 2.25, valorTotal: 27.00 },
            { codigoProduto: '211', descricao: 'CORRETIVO EM FITA 6MX5MM - JOCAR OFFICE', unidade: 'UN', quantidade: 4, valorUnitario: 6.50, valorTotal: 26.00 },
            { codigoProduto: 'RAF12', descricao: 'MINA DE GRAFITE 0.7MM ESTOJO', unidade: 'ESTJ', quantidade: 4, valorUnitario: 11.90, valorTotal: 47.60 },
            { codigoProduto: '35.CR', descricao: 'PASTA CANALETA A4 CRISTAL 230X310X7MM ACP', unidade: 'UN', quantidade: 30, valorUnitario: 2.30, valorTotal: 69.00 },
            { codigoProduto: '13', descricao: 'QUADRO DE AVISO CORTICA ACABAMENTO ALUMINIO A 120 X 090 CM', unidade: 'UN', quantidade: 1, valorUnitario: 165.00, valorTotal: 165.00 }
          ]
        }
      }
    });
    console.log('Nota fiscal de exemplo cadastrada (Comercial Terra Ltda / NF 50201).');
  }

  console.log('Semeadura concluída com sucesso!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
