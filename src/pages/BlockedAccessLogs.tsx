import { NeonPageHeader } from "@/components/layout/NeonPageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import { Search, RefreshCw, ShieldX, Globe, MapPin, TrendingUp, Filter, X } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, Legend } from "recharts";
import { EmptyState, EmptyErrorState } from '@/components/ui/empty-state';
import { usePageTitle } from '@/hooks/usePageTitle';
import { useBlockedAccessLogs } from '@/hooks/useBlockedAccessLogs';

import { safeFormatDatePtBR } from "@/lib/safe-date";
const COLORS = ['hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))', 'hsl(var(--chart-5))'];

const BlockedAccessLogs = () => {
  usePageTitle('Acessos Bloqueados');

  const {
    loading, searchTerm, setSearchTerm, dateRange, setDateRange,
    countryFilter, setCountryFilter, reasonFilter, setReasonFilter,
    dailyStats, reasonStats, countryStats, uniqueCountriesList, uniqueReasonsList,
    filteredLogs, clearFilters, hasActiveFilters, totalBlocks, uniqueIPs, uniqueCountries,
    fetchLogs, erro } = useBlockedAccessLogs();

  return (
    <div className="space-y-6">
      <NeonPageHeader
        title="Histórico de Bloqueios"
        description="Registro de tentativas de acesso bloqueadas por IP"
        icon={<ShieldX className="h-5 w-5 text-destructive" />}
        actions={
          <>
            <Select value={dateRange} onValueChange={setDateRange}>
              <SelectTrigger className="w-[180px]"><SelectValue placeholder="Período" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="7">Últimos 7 dias</SelectItem>
                <SelectItem value="14">Últimos 14 dias</SelectItem>
                <SelectItem value="30">Últimos 30 dias</SelectItem>
                <SelectItem value="90">Últimos 90 dias</SelectItem>
              </SelectContent>
            </Select>
            <Button aria-label="Atualizar a lista de bloqueios" variant="outline" size="icon" onClick={fetchLogs} disabled={loading}>
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </Button>
          </>
        }
      />

      {/* Erro corta os numeros: "0 bloqueios" numa tela de seguranca e numero
          falso e esconde ataque em andamento (auditoria 933, achado 8). */}
      {erro ? (
        <EmptyErrorState
          title="Nao foi possivel carregar os bloqueios de acesso"
          description={erro}
          hint="Nenhum numero e exibido aqui, nem zero: sem leitura nao existe prova de que ninguem foi bloqueado."
          onRetry={() => { void fetchLogs(); }}
        />
      ) : (
        <>
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Bloqueios</CardTitle>
            <ShieldX className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalBlocks}</div>
            <p className="text-xs text-muted-foreground">nos últimos {dateRange} dias</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">IPs Únicos</CardTitle>
            <Globe className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{uniqueIPs}</div>
            <p className="text-xs text-muted-foreground">endereços diferentes bloqueados</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Países</CardTitle>
            <MapPin className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{uniqueCountries}</div>
            <p className="text-xs text-muted-foreground">países de origem</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><TrendingUp className="h-5 w-5" />Bloqueios por Dia</CardTitle>
            <CardDescription>Tendência de bloqueios no período selecionado</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailyStats}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} className="fill-muted-foreground" />
                  <YAxis tick={{ fontSize: 12 }} className="fill-muted-foreground" />
                  <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px' }} labelStyle={{ color: 'hsl(var(--foreground))' }} />
                  <Bar dataKey="count" name="Bloqueios" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Globe className="h-5 w-5" />Top Países</CardTitle>
            <CardDescription>Países com mais tentativas bloqueadas</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={countryStats} cx="50%" cy="50%" labelLine={false}
                    label={({ country, percent }: { country?: string; percent?: number }) => `${country} (${((percent ?? 0) * 100).toFixed(0)}%)`}
                    outerRadius={100} fill="hsl(var(--chart-1))" dataKey="count" nameKey="country">
                    {countryStats.map((_, index) => (<Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Tendência Acumulada</CardTitle>
            <CardDescription>Evolução dos bloqueios ao longo do período</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={dailyStats}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} className="fill-muted-foreground" />
                  <YAxis tick={{ fontSize: 12 }} className="fill-muted-foreground" />
                  <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px' }} />
                  <Legend />
                  <Line type="monotone" dataKey="count" name="Bloqueios" stroke="hsl(var(--destructive))" strokeWidth={2} dot={{ fill: 'hsl(var(--destructive))' }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Motivos */}
      {reasonStats.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Motivos de Bloqueio</CardTitle><CardDescription>Distribuição por tipo de bloqueio</CardDescription></CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {reasonStats.map((stat, index) => (
                <Badge key={stat.reason} variant="outline" className="text-sm py-1 px-3" style={{ borderColor: COLORS[index % COLORS.length] }}>
                  {stat.reason}: {stat.count}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Table */}
      <Card>
        <CardHeader><CardTitle>Registros Detalhados</CardTitle><CardDescription>Histórico completo de tentativas bloqueadas</CardDescription></CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4 mb-4">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Buscar por IP, email..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-8" />
              </div>
              <Select value={countryFilter} onValueChange={setCountryFilter}>
                <SelectTrigger className="w-[180px]"><Globe className="h-4 w-4 mr-2" /><SelectValue placeholder="Filtrar por país" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os países</SelectItem>
                  {uniqueCountriesList.sort().map(country => (<SelectItem key={country} value={country}>{country}</SelectItem>))}
                </SelectContent>
              </Select>
              <Select value={reasonFilter} onValueChange={setReasonFilter}>
                <SelectTrigger className="w-[200px]"><Filter className="h-4 w-4 mr-2" /><SelectValue placeholder="Filtrar por motivo" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os motivos</SelectItem>
                  {uniqueReasonsList.sort().map(reason => (<SelectItem key={reason} value={reason}>{reason}</SelectItem>))}
                </SelectContent>
              </Select>
              {hasActiveFilters && (
                <Button variant="ghost" size="sm" onClick={clearFilters} className="gap-1"><X className="h-4 w-4" />Limpar filtros</Button>
              )}
            </div>
            {hasActiveFilters && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Filter className="h-4 w-4" />
                <span>Mostrando {filteredLogs.length} registros
                  {countryFilter !== "all" && <Badge variant="secondary" className="ml-2">{countryFilter}</Badge>}
                  {reasonFilter !== "all" && <Badge variant="secondary" className="ml-2">{reasonFilter}</Badge>}
                </span>
              </div>
            )}
          </div>

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data/Hora</TableHead><TableHead>Email</TableHead><TableHead>IP</TableHead>
                  <TableHead>Localização</TableHead><TableHead>Motivo</TableHead><TableHead>User Agent</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={6} className="text-center py-8"><RefreshCw className="h-6 w-6 animate-spin mx-auto text-muted-foreground" /></TableCell></TableRow>
                ) : filteredLogs.length === 0 ? (
                  <TableRow><TableCell colSpan={6} className="py-4">
                    <EmptyState
                      variant="minimal"
                      size="sm"
                      iconType="denied"
                      title="Nenhum registro encontrado"
                      description="Uma tentativa só entra aqui quando o bloqueio por IP está ligado e alguém de fora tenta acessar. Com a whitelist desligada nada é barrado, então a tabela vazia é o esperado."
                    />
                  </TableCell></TableRow>
                ) : (
                  filteredLogs.slice(0, 50).map((log) => (
                    <TableRow key={log.id}>
                      <TableCell className="font-mono text-xs">{safeFormatDatePtBR(log.created_at, "dd/MM/yyyy HH:mm:ss")}</TableCell>
                      <TableCell>{log.user_email || "-"}</TableCell>
                      <TableCell className="font-mono text-sm">{log.ip_address}</TableCell>
                      <TableCell>
                        {log.city && log.country ? (
                          <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{log.city}, {log.country}{log.country_code && <span className="text-xs text-muted-foreground">({log.country_code})</span>}</span>
                        ) : log.country ? (<span className="flex items-center gap-1"><Globe className="h-3 w-3" />{log.country}</span>) : "-"}
                      </TableCell>
                      <TableCell><Badge variant="destructive" className="text-xs">{log.reason}</Badge></TableCell>
                      <TableCell className="max-w-[200px] truncate text-xs text-muted-foreground">{log.user_agent || "-"}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
          {filteredLogs.length > 50 && <p className="text-sm text-muted-foreground mt-4 text-center">Mostrando 50 de {filteredLogs.length} registros</p>}
        </CardContent>
      </Card>
        </>
      )}
    </div>
  );
};

export default BlockedAccessLogs;
