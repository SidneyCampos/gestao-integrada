/**
 * @file NotaFiscalController.js
 * @description Controlador para o módulo de Notas Fiscais do Almoxarifado Central.
 * Gerencia o cadastro de notas, itens faturados, alteração de status e consulta.
 * @module Almoxarifado/NotaFiscalController
 */

const prisma = require('../../shared/database/prisma');

class NotaFiscalController {
    /**
     * Lista todas as notas fiscais com opção de filtros.
     */
    static async listar(req, res) {
        try {
            const { busca, fornecedor, status, dataInicio, dataFim } = req.query;

            const where = {};

            if (status) {
                where.status = status;
            }

            if (fornecedor) {
                where.fornecedor = { contains: fornecedor, mode: 'insensitive' };
            }

            if (dataInicio && dataFim) {
                const dFim = new Date(dataFim);
                dFim.setUTCHours(23, 59, 59, 999);
                where.dataRecebimento = {
                    gte: new Date(dataInicio),
                    lte: dFim
                };
            }

            if (busca) {
                const termo = busca.trim();
                where.OR = [
                    { numeroNota: { contains: termo, mode: 'insensitive' } },
                    { fornecedor: { contains: termo, mode: 'insensitive' } },
                    { numeroEmpenho: { contains: termo, mode: 'insensitive' } },
                    { chaveAcesso: { contains: termo, mode: 'insensitive' } },
                    { observacoes: { contains: termo, mode: 'insensitive' } }
                ];
            }

            const notas = await prisma.notaFiscal.findMany({
                where,
                include: {
                    itens: true,
                    usuarioRegistro: {
                        select: { id: true, nome: true }
                    }
                },
                orderBy: {
                    dataRecebimento: 'desc'
                }
            });

            return res.status(200).json(notas);
        } catch (erro) {
            console.error("[NOTA_FISCAL_LIST_ERROR]", erro);
            return res.status(500).json({ erro: "Erro ao buscar notas fiscais." });
        }
    }

    /**
     * Busca os detalhes de uma nota fiscal pelo ID.
     */
    static async buscarPorId(req, res) {
        try {
            const { id } = req.params;
            const nota = await prisma.notaFiscal.findUnique({
                where: { id: parseInt(id) },
                include: {
                    itens: true,
                    usuarioRegistro: { select: { id: true, nome: true } }
                }
            });

            if (!nota) {
                return res.status(404).json({ erro: "Nota fiscal não encontrada." });
            }

            return res.status(200).json(nota);
        } catch (erro) {
            console.error("[NOTA_FISCAL_GET_BY_ID_ERROR]", erro);
            return res.status(500).json({ erro: "Erro ao buscar detalhes da nota fiscal." });
        }
    }

    /**
     * Cadastra uma nova Nota Fiscal com seus itens.
     */
    static async criar(req, res) {
        try {
            const {
                numeroNota,
                serie,
                chaveAcesso,
                fornecedor,
                cnpjFornecedor,
                numeroEmpenho,
                dataEmissao,
                dataRecebimento,
                valorTotal,
                status,
                observacoes,
                itens
            } = req.body;

            if (!numeroNota || !fornecedor || !dataEmissao) {
                return res.status(400).json({
                    erro: "Número da nota fiscal, fornecedor e data de emissão são obrigatórios."
                });
            }

            const usuarioRegistroId = req.usuario?.id;
            if (!usuarioRegistroId) {
                return res.status(401).json({ erro: "Usuário não autenticado." });
            }

            // Tratamento dos itens da nota
            const itensFormatados = (itens || []).map(item => {
                const q = parseFloat(item.quantidade) || 1;
                const vu = parseFloat(item.valorUnitario) || 0;
                const vt = parseFloat(item.valorTotal) || (q * vu);
                return {
                    codigoProduto: item.codigoProduto ? String(item.codigoProduto).trim() : null,
                    descricao: String(item.descricao || '').trim(),
                    unidade: String(item.unidade || 'UN').trim(),
                    quantidade: q,
                    valorUnitario: vu,
                    valorTotal: vt
                };
            }).filter(i => i.descricao.length > 0);

            // Calcula o valor total se não informado
            const valorTotalCalculado = valorTotal !== undefined && valorTotal !== null
                ? parseFloat(valorTotal)
                : itensFormatados.reduce((acc, curr) => acc + curr.valorTotal, 0);

            const novaNota = await prisma.notaFiscal.create({
                data: {
                    numeroNota: String(numeroNota).trim(),
                    serie: serie ? String(serie).trim() : "1",
                    chaveAcesso: chaveAcesso ? String(chaveAcesso).replace(/\s+/g, '') : null,
                    fornecedor: String(fornecedor).trim(),
                    cnpjFornecedor: cnpjFornecedor ? String(cnpjFornecedor).trim() : null,
                    numeroEmpenho: numeroEmpenho ? String(numeroEmpenho).trim() : null,
                    dataEmissao: new Date(dataEmissao),
                    dataRecebimento: dataRecebimento ? new Date(dataRecebimento) : new Date(),
                    valorTotal: valorTotalCalculado,
                    status: status || "RECEBIDO",
                    observacoes: observacoes ? String(observacoes).trim() : null,
                    usuarioRegistroId,
                    itens: {
                        create: itensFormatados
                    }
                },
                include: {
                    itens: true,
                    usuarioRegistro: { select: { id: true, nome: true } }
                }
            });

            return res.status(201).json(novaNota);
        } catch (erro) {
            console.error("[NOTA_FISCAL_CREATE_ERROR]", erro);
            return res.status(500).json({ erro: "Erro ao cadastrar nota fiscal." });
        }
    }

    /**
     * Atualiza dados ou status de uma Nota Fiscal existente.
     */
    static async atualizar(req, res) {
        try {
            const { id } = req.params;
            const {
                numeroNota,
                serie,
                chaveAcesso,
                fornecedor,
                cnpjFornecedor,
                numeroEmpenho,
                dataEmissao,
                dataRecebimento,
                valorTotal,
                status,
                observacoes,
                itens
            } = req.body;

            const notaExistente = await prisma.notaFiscal.findUnique({
                where: { id: parseInt(id) }
            });

            if (!notaExistente) {
                return res.status(404).json({ erro: "Nota fiscal não encontrada para atualização." });
            }

            // Se itens forem enviados, substitui os itens antigos
            let acaoItens = undefined;
            if (Array.isArray(itens)) {
                const itensFormatados = itens.map(item => {
                    const q = parseFloat(item.quantidade) || 1;
                    const vu = parseFloat(item.valorUnitario) || 0;
                    const vt = parseFloat(item.valorTotal) || (q * vu);
                    return {
                        codigoProduto: item.codigoProduto ? String(item.codigoProduto).trim() : null,
                        descricao: String(item.descricao || '').trim(),
                        unidade: String(item.unidade || 'UN').trim(),
                        quantidade: q,
                        valorUnitario: vu,
                        valorTotal: vt
                    };
                }).filter(i => i.descricao.length > 0);

                acaoItens = {
                    deleteMany: {},
                    create: itensFormatados
                };
            }

            const notaAtualizada = await prisma.notaFiscal.update({
                where: { id: parseInt(id) },
                data: {
                    ...(numeroNota && { numeroNota: String(numeroNota).trim() }),
                    ...(serie !== undefined && { serie: String(serie).trim() }),
                    ...(chaveAcesso !== undefined && { chaveAcesso: chaveAcesso ? String(chaveAcesso).replace(/\s+/g, '') : null }),
                    ...(fornecedor && { fornecedor: String(fornecedor).trim() }),
                    ...(cnpjFornecedor !== undefined && { cnpjFornecedor: cnpjFornecedor ? String(cnpjFornecedor).trim() : null }),
                    ...(numeroEmpenho !== undefined && { numeroEmpenho: numeroEmpenho ? String(numeroEmpenho).trim() : null }),
                    ...(dataEmissao && { dataEmissao: new Date(dataEmissao) }),
                    ...(dataRecebimento && { dataRecebimento: new Date(dataRecebimento) }),
                    ...(valorTotal !== undefined && { valorTotal: parseFloat(valorTotal) }),
                    ...(status && { status }),
                    ...(observacoes !== undefined && { observacoes: observacoes ? String(observacoes).trim() : null }),
                    ...(acaoItens && { itens: acaoItens })
                },
                include: {
                    itens: true,
                    usuarioRegistro: { select: { id: true, nome: true } }
                }
            });

            return res.status(200).json(notaAtualizada);
        } catch (erro) {
            console.error("[NOTA_FISCAL_UPDATE_ERROR]", erro);
            return res.status(500).json({ erro: "Erro ao atualizar nota fiscal." });
        }
    }

    /**
     * Exclui uma Nota Fiscal e seus itens vinculados.
     */
    static async deletar(req, res) {
        try {
            const { id } = req.params;

            const notaExistente = await prisma.notaFiscal.findUnique({
                where: { id: parseInt(id) }
            });

            if (!notaExistente) {
                return res.status(404).json({ erro: "Nota fiscal não encontrada para exclusão." });
            }

            await prisma.notaFiscal.delete({
                where: { id: parseInt(id) }
            });

            return res.status(200).json({ mensagem: "Nota fiscal excluída com sucesso." });
        } catch (erro) {
            console.error("[NOTA_FISCAL_DELETE_ERROR]", erro);
            return res.status(500).json({ erro: "Erro ao excluir nota fiscal." });
        }
    }
}

module.exports = NotaFiscalController;
