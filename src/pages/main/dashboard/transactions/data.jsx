import React from "react";
import { Link, useSearchParams } from "react-router-dom";
import { BlockBetween, BlockHead, BlockHeadContent, BlockTitle, Icon } from "../../../../components/Component";
import Content from "../../../../layout/content/Content";
import Head from "../../../../layout/head/Head";
import { ServiceTransactionTable } from "./service-txns-table";
import { useGetAllTransactions } from "../../../../api/transactions";

const DataTransactionsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const itemsPerPage = searchParams.get("limit") ?? 100;
  const currentPage = searchParams.get("page") ?? 1;
  const status = searchParams.get("status") ?? "";
  const search = searchParams.get("search") ?? "";
  const startDate = searchParams.get("startDate") ?? "";
  const endDate = searchParams.get("endDate") ?? "";
  const channel = searchParams.get("channel") ?? "";
  const provider = searchParams.get("provider") ?? "";
  const service = searchParams.get("service") ?? "";

  const { isLoading, data, error } = useGetAllTransactions(
    currentPage,
    itemsPerPage,
    status,
    search,
    channel,
    startDate,
    endDate,
    "",
    "data",
    provider,
    service,
  );

  return (
    <React.Fragment>
      <Head title="Data Transaction"></Head>
      <Content>
        <BlockHead size="sm">
          <BlockBetween>
            <BlockHeadContent>
              <BlockTitle>Data Transactions</BlockTitle>
            </BlockHeadContent>
            <BlockHeadContent>
              <Link
                to="/analytics/data-products"
                className="btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-1"
              >
                <Icon name="bar-chart" />
                <span>Product & Network Stats</span>
              </Link>
            </BlockHeadContent>
          </BlockBetween>
        </BlockHead>

        <ServiceTransactionTable showStats type="data" purpose={"Data"} data={data?.data} isLoading={isLoading} showType />
      </Content>
    </React.Fragment>
  );
};

export default DataTransactionsPage;
