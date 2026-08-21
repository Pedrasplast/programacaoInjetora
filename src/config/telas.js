import {
  CalendarDays,
  ClipboardList,
  Clock3,
  CloudCog,
  Factory,
  Gauge,
  Package,
  Route,
  Settings2,
  ShoppingCart,
  Users,
  Warehouse,
  BarChart3,
} from "lucide-react";


export const TELAS_NAVEGACAO = [
  {
    id: "injetoras",
    nome: "Injetoras",
    rota: "/injetoras",
    icone: Factory,
  },

  {
    id: "produtos",
    nome: "Produtos",
    rota: "/produtos",
    icone: Package,
  },

  {
    id: "produto-injetora",
    nome: "Produto × Injetora",
    rota: "/produto-injetora",
    icone: Settings2,
  },

  {
    id: "processo",
    nome: "Ciclos",
    rota: "/processo",
    icone: Gauge,
  },

  {
    id: "turnos",
    nome: "Turnos",
    rota: "/turnos",
    icone: Clock3,
  },

  {
    id: "calendario",
    nome: "Calendário",
    rota: "/calendario",
    icone: CalendarDays,
  },

  {
    id: "estoque",
    nome: "Estoque",
    rota: "/estoque",
    icone: Warehouse,
  },

  {
    id: "pedidos",
    nome: "Pedidos",
    rota: "/pedidos",
    icone: ShoppingCart,
  },

  {
    id: "necessidades",
    nome: "Necessidades",
    rota: "/necessidades",
    icone: ClipboardList,
  },

  {
    id: "programacao",
    nome: "Programação",
    rota: "/programacao",
    icone: Route,
  },

  {
    id: "integracao-omie",
    nome: "Integração Omie",
    rota: "/integracao-omie",
    icone: CloudCog,
  },

  {
    id: "usuarios",
    nome: "Usuários",
    rota: "/usuarios",
    icone: Users,
  },

  {
    id: "decisao-producao",
    nome: "Decisão de Produção",
    rota: "/decisao-producao",
    icone: BarChart3,
  }
];


export function obterRotaTela(
  telaId,
) {
  return (
    TELAS_NAVEGACAO.find(
      (
        tela,
      ) =>
        tela.id ===
        telaId,
    )?.rota ||
    "/injetoras"
  );
}