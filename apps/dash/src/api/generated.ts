/* eslint-disable */
/* tslint:disable */
// @ts-nocheck
/*
 * ---------------------------------------------------------------
 * ## THIS FILE WAS GENERATED VIA SWAGGER-TYPESCRIPT-API        ##
 * ##                                                           ##
 * ## AUTHOR: acacode                                           ##
 * ## SOURCE: https://github.com/acacode/swagger-typescript-api ##
 * ---------------------------------------------------------------
 */

/** @format int32 */
export enum ApiSharedV1TestEnum {
  TestEnumTESTENUMUNSPECIFIED = 0,
  TestEnumTESTENUMVALUE1 = 1,
  TestEnumTESTENUMVALUE2 = 2,
}

export interface ApiDashV1CreateAdminRequest {
  admin?: EntpbAdmin;
}

export interface ApiDashV1CreateAdminResponse {
  admin?: EntpbAdmin;
}

export interface ApiDashV1CreateKeyValueStoreRequest {
  key_value_store?: EntpbKeyValueStore;
}

export interface ApiDashV1CreateKeyValueStoreResponse {
  key_value_store?: EntpbKeyValueStore;
}

export type ApiDashV1DeleteAdminResponse = object;

export type ApiDashV1DeleteAdminSessionResponse = object;

export type ApiDashV1DeleteKeyValueStoreResponse = object;

export interface ApiDashV1GetAdminResponse {
  admin?: EntpbAdmin;
}

export interface ApiDashV1GetKeyValueStoreResponse {
  key_value_store?: EntpbKeyValueStore;
}

export interface ApiDashV1HistoryResponse {
  entries?: ApiDashV1LogEntry[];
  latest_seq?: number;
  more?: boolean;
  stream_id?: string;
}

export interface ApiDashV1ListAdminRolesResponse {
  roles?: string[];
}

export interface ApiDashV1ListAdminSessionsResponse {
  admin_sessions?: EntpbAdminSession[];
  total_page?: number;
  total_size?: number;
}

export interface ApiDashV1ListAdminsResponse {
  admins?: EntpbAdmin[];
  total_page?: number;
  total_size?: number;
}

export interface ApiDashV1ListKeyValueStoresResponse {
  key_value_stores?: EntpbKeyValueStore[];
  total_page?: number;
  total_size?: number;
}

export interface ApiDashV1LogEntry {
  attrs?: StructpbStruct;
  level?: string;
  message?: string;
  name?: string;
  seq?: number;
  time?: TimestamppbTimestamp;
}

export interface ApiDashV1LoginWithPasswordRequest {
  password?: string;
  username?: string;
}

export interface ApiDashV1LoginWithPasswordResponse {
  access_token?: string;
  expires_at?: number;
  refresh_token?: string;
}

export interface ApiDashV1LogoutRequest {
  /**
   * Intentionally NOT required. Clearing the cookie is the point of the call,
   * and a client that still holds the cookie but lost its refresh token (page
   * reload, wiped local storage) must be able to do exactly that. Marking this
   * required makes the request fail validation before the handler runs, so the
   * cookie survives the logout it was supposed to perform.
   */
  refresh_token?: string;
}

export type ApiDashV1LogoutResponse = object;

export interface ApiDashV1RefreshTokenRequest {
  refresh_token?: string;
}

export interface ApiDashV1RefreshTokenResponse {
  access_token?: string;
  expires_at?: number;
  refresh_token?: string;
}

export type ApiDashV1ResetCacheResponse = object;

export interface ApiDashV1TailResponse {
  /** dropped is the number of live entries dropped since the previous frame. */
  dropped?: number;
  entries?: ApiDashV1LogEntry[];
  last_seq?: number;
  /** reset means stream_id belonged to an earlier process instance. */
  reset?: boolean;
  stream_id?: string;
  /** truncated means the requested sequence has fallen out of the ring. */
  truncated?: boolean;
}

export interface ApiDashV1UpdateAdminRequest {
  admin?: EntpbAdmin;
}

export interface ApiDashV1UpdateAdminResponse {
  admin?: EntpbAdmin;
}

export interface ApiDashV1UpdateKeyValueStoreRequest {
  key_value_store?: EntpbKeyValueStore;
}

export interface ApiDashV1UpdateKeyValueStoreResponse {
  key_value_store?: EntpbKeyValueStore;
}

export interface ApiSharedV1BodyPathTestRequestRequest {
  field_test1?: string;
  field_test2?: number;
}

export interface ApiSharedV1BodyPathTestResponseResponse {
  field_test1?: string;
  field_test2?: number;
}

export interface ApiSharedV1RunTestRequest {
  field_test1?: string;
  field_test2?: number;
}

export interface ApiSharedV1RunTestResponse {
  enum_test1?: ApiSharedV1TestEnum[];
  field_test1?: string;
  field_test2?: number;
  path_test1?: string;
  path_test2?: number;
  query_test1?: string;
  query_test2?: number;
}

export interface ApiSharedV1UploadAuthorization {
  headers?: Record<string, string>;
  method?: string;
  type?: string;
  value?: string;
}

export interface ApiSharedV1UploadFileInfo {
  key?: string;
  url?: string;
}

export interface ApiSharedV1UploadTokenRequest {
  filename?: string;
}

export interface ApiSharedV1UploadTokenResponse {
  authorization?: ApiSharedV1UploadAuthorization;
  file?: ApiSharedV1UploadFileInfo;
}

export interface EntpbAdmin {
  /** 头像 */
  avatar?: string;
  /** 创建时间 */
  created_at?: number;
  /** 用户ID */
  id?: number;
  /** 昵称 */
  nickname?: string;
  /** 密码 */
  password?: string;
  /** 权限 */
  roles?: string[];
  /** 更新时间 */
  updated_at?: number;
  /** 用户名 */
  username?: string;
}

export interface EntpbAdminSession {
  /** 创建时间 */
  created_at?: number;
  /** 设备信息 */
  device_info?: string;
  /** 过期时间 */
  expires?: number;
  /** 会话ID */
  id?: number;
  /** IP地址 */
  ip_address?: string;
  /** 是否已撤销 */
  is_revoked?: boolean;
  /** 会话ID */
  session_key?: string;
  /** 用户ID */
  uid?: number;
  /** 更新时间 */
  updated_at?: number;
}

export interface EntpbKeyValueStore {
  /** 创建时间 */
  created_at?: number;
  /** ID */
  id?: number;
  /** 键 */
  key?: string;
  /** 更新时间 */
  updated_at?: number;
  /** 值 */
  value?: number[];
}

export interface HttpzDataResponseApiDashV1CreateAdminResponse {
  /**
   * Code is an optional application-specific code for a successful result.
   * WithJson never sets it, so it is omitted unless a handler that builds
   * the envelope itself fills it in.
   * @default 0
   */
  code?: number;
  data?: ApiDashV1CreateAdminResponse;
  /** @default true */
  success?: boolean;
}

export interface HttpzDataResponseApiDashV1CreateKeyValueStoreResponse {
  /**
   * Code is an optional application-specific code for a successful result.
   * WithJson never sets it, so it is omitted unless a handler that builds
   * the envelope itself fills it in.
   * @default 0
   */
  code?: number;
  data?: ApiDashV1CreateKeyValueStoreResponse;
  /** @default true */
  success?: boolean;
}

export interface HttpzDataResponseApiDashV1DeleteAdminResponse {
  /**
   * Code is an optional application-specific code for a successful result.
   * WithJson never sets it, so it is omitted unless a handler that builds
   * the envelope itself fills it in.
   * @default 0
   */
  code?: number;
  data?: ApiDashV1DeleteAdminResponse;
  /** @default true */
  success?: boolean;
}

export interface HttpzDataResponseApiDashV1DeleteAdminSessionResponse {
  /**
   * Code is an optional application-specific code for a successful result.
   * WithJson never sets it, so it is omitted unless a handler that builds
   * the envelope itself fills it in.
   * @default 0
   */
  code?: number;
  data?: ApiDashV1DeleteAdminSessionResponse;
  /** @default true */
  success?: boolean;
}

export interface HttpzDataResponseApiDashV1DeleteKeyValueStoreResponse {
  /**
   * Code is an optional application-specific code for a successful result.
   * WithJson never sets it, so it is omitted unless a handler that builds
   * the envelope itself fills it in.
   * @default 0
   */
  code?: number;
  data?: ApiDashV1DeleteKeyValueStoreResponse;
  /** @default true */
  success?: boolean;
}

export interface HttpzDataResponseApiDashV1GetAdminResponse {
  /**
   * Code is an optional application-specific code for a successful result.
   * WithJson never sets it, so it is omitted unless a handler that builds
   * the envelope itself fills it in.
   * @default 0
   */
  code?: number;
  data?: ApiDashV1GetAdminResponse;
  /** @default true */
  success?: boolean;
}

export interface HttpzDataResponseApiDashV1GetKeyValueStoreResponse {
  /**
   * Code is an optional application-specific code for a successful result.
   * WithJson never sets it, so it is omitted unless a handler that builds
   * the envelope itself fills it in.
   * @default 0
   */
  code?: number;
  data?: ApiDashV1GetKeyValueStoreResponse;
  /** @default true */
  success?: boolean;
}

export interface HttpzDataResponseApiDashV1HistoryResponse {
  /**
   * Code is an optional application-specific code for a successful result.
   * WithJson never sets it, so it is omitted unless a handler that builds
   * the envelope itself fills it in.
   * @default 0
   */
  code?: number;
  data?: ApiDashV1HistoryResponse;
  /** @default true */
  success?: boolean;
}

export interface HttpzDataResponseApiDashV1ListAdminRolesResponse {
  /**
   * Code is an optional application-specific code for a successful result.
   * WithJson never sets it, so it is omitted unless a handler that builds
   * the envelope itself fills it in.
   * @default 0
   */
  code?: number;
  data?: ApiDashV1ListAdminRolesResponse;
  /** @default true */
  success?: boolean;
}

export interface HttpzDataResponseApiDashV1ListAdminSessionsResponse {
  /**
   * Code is an optional application-specific code for a successful result.
   * WithJson never sets it, so it is omitted unless a handler that builds
   * the envelope itself fills it in.
   * @default 0
   */
  code?: number;
  data?: ApiDashV1ListAdminSessionsResponse;
  /** @default true */
  success?: boolean;
}

export interface HttpzDataResponseApiDashV1ListAdminsResponse {
  /**
   * Code is an optional application-specific code for a successful result.
   * WithJson never sets it, so it is omitted unless a handler that builds
   * the envelope itself fills it in.
   * @default 0
   */
  code?: number;
  data?: ApiDashV1ListAdminsResponse;
  /** @default true */
  success?: boolean;
}

export interface HttpzDataResponseApiDashV1ListKeyValueStoresResponse {
  /**
   * Code is an optional application-specific code for a successful result.
   * WithJson never sets it, so it is omitted unless a handler that builds
   * the envelope itself fills it in.
   * @default 0
   */
  code?: number;
  data?: ApiDashV1ListKeyValueStoresResponse;
  /** @default true */
  success?: boolean;
}

export interface HttpzDataResponseApiDashV1LoginWithPasswordResponse {
  /**
   * Code is an optional application-specific code for a successful result.
   * WithJson never sets it, so it is omitted unless a handler that builds
   * the envelope itself fills it in.
   * @default 0
   */
  code?: number;
  data?: ApiDashV1LoginWithPasswordResponse;
  /** @default true */
  success?: boolean;
}

export interface HttpzDataResponseApiDashV1LogoutResponse {
  /**
   * Code is an optional application-specific code for a successful result.
   * WithJson never sets it, so it is omitted unless a handler that builds
   * the envelope itself fills it in.
   * @default 0
   */
  code?: number;
  data?: ApiDashV1LogoutResponse;
  /** @default true */
  success?: boolean;
}

export interface HttpzDataResponseApiDashV1RefreshTokenResponse {
  /**
   * Code is an optional application-specific code for a successful result.
   * WithJson never sets it, so it is omitted unless a handler that builds
   * the envelope itself fills it in.
   * @default 0
   */
  code?: number;
  data?: ApiDashV1RefreshTokenResponse;
  /** @default true */
  success?: boolean;
}

export interface HttpzDataResponseApiDashV1ResetCacheResponse {
  /**
   * Code is an optional application-specific code for a successful result.
   * WithJson never sets it, so it is omitted unless a handler that builds
   * the envelope itself fills it in.
   * @default 0
   */
  code?: number;
  data?: ApiDashV1ResetCacheResponse;
  /** @default true */
  success?: boolean;
}

export interface HttpzDataResponseApiDashV1UpdateAdminResponse {
  /**
   * Code is an optional application-specific code for a successful result.
   * WithJson never sets it, so it is omitted unless a handler that builds
   * the envelope itself fills it in.
   * @default 0
   */
  code?: number;
  data?: ApiDashV1UpdateAdminResponse;
  /** @default true */
  success?: boolean;
}

export interface HttpzDataResponseApiDashV1UpdateKeyValueStoreResponse {
  /**
   * Code is an optional application-specific code for a successful result.
   * WithJson never sets it, so it is omitted unless a handler that builds
   * the envelope itself fills it in.
   * @default 0
   */
  code?: number;
  data?: ApiDashV1UpdateKeyValueStoreResponse;
  /** @default true */
  success?: boolean;
}

export interface HttpzDataResponseApiSharedV1RunTestResponse {
  /**
   * Code is an optional application-specific code for a successful result.
   * WithJson never sets it, so it is omitted unless a handler that builds
   * the envelope itself fills it in.
   * @default 0
   */
  code?: number;
  data?: ApiSharedV1RunTestResponse;
  /** @default true */
  success?: boolean;
}

export interface HttpzDataResponseApiSharedV1UploadTokenResponse {
  /**
   * Code is an optional application-specific code for a successful result.
   * WithJson never sets it, so it is omitted unless a handler that builds
   * the envelope itself fills it in.
   * @default 0
   */
  code?: number;
  data?: ApiSharedV1UploadTokenResponse;
  /** @default true */
  success?: boolean;
}

export interface HttpzDataResponseArrayApiSharedV1BodyPathTestResponseResponse {
  /**
   * Code is an optional application-specific code for a successful result.
   * WithJson never sets it, so it is omitted unless a handler that builds
   * the envelope itself fills it in.
   * @default 0
   */
  code?: number;
  data?: ApiSharedV1BodyPathTestResponseResponse[];
  /** @default true */
  success?: boolean;
}

export interface HttpzErrorResponse {
  /**
   * Code is an application-specific error code and is 0 for unclassified
   * errors. HTTP-level semantics are carried by the response status code,
   * while human-readable details live in Message (and Error in debug mode).
   * @default 0
   */
  code?: number;
  error?: string;
  message?: string;
  /** @default false */
  success?: boolean;
}

export interface StructpbStruct {
  /** Unordered map of dynamically typed values. */
  fields?: Record<string, StructpbValue>;
}

export interface StructpbValue {
  /**
   * The kind of value.
   *
   * Types that are valid to be assigned to Kind:
   *
   * 	*Value_NullValue
   * 	*Value_NumberValue
   * 	*Value_StringValue
   * 	*Value_BoolValue
   * 	*Value_StructValue
   * 	*Value_ListValue
   */
  kind?: any;
}

export interface TimestamppbTimestamp {
  /**
   * Non-negative fractions of a second at nanosecond resolution. This field is
   * the nanosecond portion of the duration, not an alternative to seconds.
   * Negative second values with fractions must still have non-negative nanos
   * values that count forward in time. Must be between 0 and 999,999,999
   * inclusive.
   */
  nanos?: number;
  /**
   * Represents seconds of UTC time since Unix epoch 1970-01-01T00:00:00Z. Must
   * be between -62135596800 and 253402300799 inclusive (which corresponds to
   * 0001-01-01T00:00:00Z to 9999-12-31T23:59:59Z).
   */
  seconds?: number;
}

export type AdminSessionDeleteDeleteData =
  HttpzDataResponseApiDashV1DeleteAdminSessionResponse;

export type AdminSessionListListData =
  HttpzDataResponseApiDashV1ListAdminSessionsResponse;

export type AdminCreateCreateData =
  HttpzDataResponseApiDashV1CreateAdminResponse;

export type AdminDeleteDeleteData =
  HttpzDataResponseApiDashV1DeleteAdminResponse;

export type AdminDetailDetailData = HttpzDataResponseApiDashV1GetAdminResponse;

export type AdminListListData = HttpzDataResponseApiDashV1ListAdminsResponse;

export type AdminRoleListListData =
  HttpzDataResponseApiDashV1ListAdminRolesResponse;

export type AdminUpdateCreateData =
  HttpzDataResponseApiDashV1UpdateAdminResponse;

export type AuthLoginCreateData =
  HttpzDataResponseApiDashV1LoginWithPasswordResponse;

export type AuthLogoutCreateData = HttpzDataResponseApiDashV1LogoutResponse;

export type AuthRefreshCreateData =
  HttpzDataResponseApiDashV1RefreshTokenResponse;

export type CacheResetCreateData = HttpzDataResponseApiDashV1ResetCacheResponse;

export type KeyValueStoreCreateCreateData =
  HttpzDataResponseApiDashV1CreateKeyValueStoreResponse;

export type KeyValueStoreDeleteDeleteData =
  HttpzDataResponseApiDashV1DeleteKeyValueStoreResponse;

export type KeyValueStoreDetailDetailData =
  HttpzDataResponseApiDashV1GetKeyValueStoreResponse;

export type KeyValueStoreListListData =
  HttpzDataResponseApiDashV1ListKeyValueStoresResponse;

export type KeyValueStoreUpdateCreateData =
  HttpzDataResponseApiDashV1UpdateKeyValueStoreResponse;

export type LogsHistoryListData = HttpzDataResponseApiDashV1HistoryResponse;

export type LogsTailListData = ApiDashV1TailResponse;

export type TestBodyPathTestCreateData =
  HttpzDataResponseArrayApiSharedV1BodyPathTestResponseResponse;

export type TestSecondCreateData = HttpzDataResponseApiSharedV1RunTestResponse;

export type UploadTokenCreateData =
  HttpzDataResponseApiSharedV1UploadTokenResponse;

import type {
  AxiosInstance,
  AxiosRequestConfig,
  AxiosResponse,
  HeadersDefaults,
  ResponseType,
} from "axios";
import axios from "axios";

export type QueryParamsType = Record<string | number, any>;

export interface FullRequestParams
  extends Omit<AxiosRequestConfig, "data" | "params" | "url" | "responseType"> {
  /** set parameter to `true` for call `securityWorker` for this request */
  secure?: boolean;
  /** request path */
  path: string;
  /** content type of request body */
  type?: ContentType;
  /** query params */
  query?: QueryParamsType;
  /** format of response (i.e. response.json() -> format: "json") */
  format?: ResponseType;
  /** request body */
  body?: unknown;
}

export type RequestParams = Omit<
  FullRequestParams,
  "body" | "method" | "query" | "path"
>;

export interface ApiConfig<SecurityDataType = unknown>
  extends Omit<AxiosRequestConfig, "data" | "cancelToken"> {
  securityWorker?: (
    securityData: SecurityDataType | null,
  ) => Promise<AxiosRequestConfig | void> | AxiosRequestConfig | void;
  secure?: boolean;
  format?: ResponseType;
}

export enum ContentType {
  Json = "application/json",
  JsonApi = "application/vnd.api+json",
  FormData = "multipart/form-data",
  UrlEncoded = "application/x-www-form-urlencoded",
  Text = "text/plain",
}

export class HttpClient<SecurityDataType = unknown> {
  public instance: AxiosInstance;
  private securityData: SecurityDataType | null = null;
  private securityWorker?: ApiConfig<SecurityDataType>["securityWorker"];
  private secure?: boolean;
  private format?: ResponseType;

  constructor({
    securityWorker,
    secure,
    format,
    ...axiosConfig
  }: ApiConfig<SecurityDataType> = {}) {
    this.instance = axios.create({
      ...axiosConfig,
      baseURL: axiosConfig.baseURL || "//localhost:8800",
    });
    this.secure = secure;
    this.format = format;
    this.securityWorker = securityWorker;
  }

  public setSecurityData = (data: SecurityDataType | null) => {
    this.securityData = data;
  };

  protected mergeRequestParams(
    params1: AxiosRequestConfig,
    params2?: AxiosRequestConfig,
  ): AxiosRequestConfig {
    const method = params1.method || (params2 && params2.method);

    return {
      ...this.instance.defaults,
      ...params1,
      ...(params2 || {}),
      headers: {
        ...((method &&
          this.instance.defaults.headers[
            method.toLowerCase() as keyof HeadersDefaults
          ]) ||
          {}),
        ...(params1.headers || {}),
        ...((params2 && params2.headers) || {}),
      },
    };
  }

  protected stringifyFormItem(formItem: unknown) {
    if (typeof formItem === "object" && formItem !== null) {
      return JSON.stringify(formItem);
    } else {
      return `${formItem}`;
    }
  }

  protected createFormData(input: Record<string, unknown>): FormData {
    if (input instanceof FormData) {
      return input;
    }
    return Object.keys(input || {}).reduce((formData, key) => {
      const property = input[key];
      const propertyContent: any[] =
        property instanceof Array ? property : [property];

      for (const formItem of propertyContent) {
        const isFileType = formItem instanceof Blob || formItem instanceof File;
        formData.append(
          key,
          isFileType ? formItem : this.stringifyFormItem(formItem),
        );
      }

      return formData;
    }, new FormData());
  }

  public request = async <T = any, _E = any>({
    secure,
    path,
    type,
    query,
    format,
    body,
    ...params
  }: FullRequestParams): Promise<AxiosResponse<T>> => {
    const secureParams =
      ((typeof secure === "boolean" ? secure : this.secure) &&
        this.securityWorker &&
        (await this.securityWorker(this.securityData))) ||
      {};
    const requestParams = this.mergeRequestParams(params, secureParams);
    const responseFormat = format || this.format || undefined;

    if (
      type === ContentType.FormData &&
      body &&
      body !== null &&
      typeof body === "object"
    ) {
      body = this.createFormData(body as Record<string, unknown>);
    }

    if (
      type === ContentType.Text &&
      body &&
      body !== null &&
      typeof body !== "string"
    ) {
      body = JSON.stringify(body);
    }

    return this.instance.request({
      ...requestParams,
      headers: {
        ...(requestParams.headers || {}),
        ...(type ? { "Content-Type": type } : {}),
      },
      params: query,
      responseType: responseFormat,
      data: body,
      url: path,
    });
  };
}

/**
 * @title sphere
 * @version 1.0.0
 * @baseUrl //localhost:8800
 * @contact
 *
 * sphere dash docs
 */
export class Api<SecurityDataType extends unknown> {
  http: HttpClient<SecurityDataType>;

  constructor(http: HttpClient<SecurityDataType>) {
    this.http = http;
  }

  api = {
    /**
     * No description
     *
     * @tags dash.v1, dash.v1.AdminSessionService
     * @name AdminSessionDeleteDelete
     * @summary DeleteAdminSession
     * @request DELETE:/api/admin-session/delete/{id}
     * @secure
     */
    adminSessionDeleteDelete: (id: number, params: RequestParams = {}) =>
      this.http.request<AdminSessionDeleteDeleteData, HttpzErrorResponse>({
        path: `/api/admin-session/delete/${id}`,
        method: "DELETE",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags dash.v1, dash.v1.AdminSessionService
     * @name AdminSessionListList
     * @summary ListAdminSessions
     * @request GET:/api/admin-session/list
     * @secure
     */
    adminSessionListList: (
      query?: {
        /** page */
        page?: number;
        /** page_size */
        page_size?: number;
      },
      params: RequestParams = {},
    ) =>
      this.http.request<AdminSessionListListData, HttpzErrorResponse>({
        path: `/api/admin-session/list`,
        method: "GET",
        query: query,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags dash.v1, dash.v1.AdminService
     * @name AdminCreateCreate
     * @summary CreateAdmin
     * @request POST:/api/admin/create
     * @secure
     */
    adminCreateCreate: (
      request: ApiDashV1CreateAdminRequest,
      params: RequestParams = {},
    ) =>
      this.http.request<AdminCreateCreateData, HttpzErrorResponse>({
        path: `/api/admin/create`,
        method: "POST",
        body: request,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags dash.v1, dash.v1.AdminService
     * @name AdminDeleteDelete
     * @summary DeleteAdmin
     * @request DELETE:/api/admin/delete/{id}
     * @secure
     */
    adminDeleteDelete: (id: number, params: RequestParams = {}) =>
      this.http.request<AdminDeleteDeleteData, HttpzErrorResponse>({
        path: `/api/admin/delete/${id}`,
        method: "DELETE",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags dash.v1, dash.v1.AdminService
     * @name AdminDetailDetail
     * @summary GetAdmin
     * @request GET:/api/admin/detail/{id}
     * @secure
     */
    adminDetailDetail: (id: number, params: RequestParams = {}) =>
      this.http.request<AdminDetailDetailData, HttpzErrorResponse>({
        path: `/api/admin/detail/${id}`,
        method: "GET",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags dash.v1, dash.v1.AdminService
     * @name AdminListList
     * @summary ListAdmins
     * @request GET:/api/admin/list
     * @secure
     */
    adminListList: (
      query?: {
        /** page */
        page?: number;
        /** page_size */
        page_size?: number;
      },
      params: RequestParams = {},
    ) =>
      this.http.request<AdminListListData, HttpzErrorResponse>({
        path: `/api/admin/list`,
        method: "GET",
        query: query,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags dash.v1, dash.v1.AdminService
     * @name AdminRoleListList
     * @summary ListAdminRoles
     * @request GET:/api/admin/role/list
     * @secure
     */
    adminRoleListList: (params: RequestParams = {}) =>
      this.http.request<AdminRoleListListData, HttpzErrorResponse>({
        path: `/api/admin/role/list`,
        method: "GET",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags dash.v1, dash.v1.AdminService
     * @name AdminUpdateCreate
     * @summary UpdateAdmin
     * @request POST:/api/admin/update
     * @secure
     */
    adminUpdateCreate: (
      request: ApiDashV1UpdateAdminRequest,
      params: RequestParams = {},
    ) =>
      this.http.request<AdminUpdateCreateData, HttpzErrorResponse>({
        path: `/api/admin/update`,
        method: "POST",
        body: request,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags dash.v1, dash.v1.AuthService
     * @name AuthLoginCreate
     * @summary LoginWithPassword
     * @request POST:/api/auth/login
     * @secure
     */
    authLoginCreate: (
      request: ApiDashV1LoginWithPasswordRequest,
      params: RequestParams = {},
    ) =>
      this.http.request<AuthLoginCreateData, HttpzErrorResponse>({
        path: `/api/auth/login`,
        method: "POST",
        body: request,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Logout deletes the auth cookie and revokes the refresh session it names.,, The cookie is HttpOnly, so this endpoint is the only way a browser can drop, that credential: scripts cannot read, overwrite, or delete it. A logout that, only clears client state leaves the token valid until it expires., Idempotent: an unparsable token or a session row that is already gone counts, as logged out and still clears the cookie. The access token itself is a JWT, and stays valid until it expires — deleting the cookie is what makes the, logout real, so send this request and let it finish before navigating away, (a navigation aborts in-flight requests and the Set-Cookie is then lost).
     *
     * @tags dash.v1, dash.v1.AuthService
     * @name AuthLogoutCreate
     * @summary Logout
     * @request POST:/api/auth/logout
     * @secure
     */
    authLogoutCreate: (
      request: ApiDashV1LogoutRequest,
      params: RequestParams = {},
    ) =>
      this.http.request<AuthLogoutCreateData, HttpzErrorResponse>({
        path: `/api/auth/logout`,
        method: "POST",
        body: request,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags dash.v1, dash.v1.AuthService
     * @name AuthRefreshCreate
     * @summary RefreshToken
     * @request POST:/api/auth/refresh
     * @secure
     */
    authRefreshCreate: (
      request: ApiDashV1RefreshTokenRequest,
      params: RequestParams = {},
    ) =>
      this.http.request<AuthRefreshCreateData, HttpzErrorResponse>({
        path: `/api/auth/refresh`,
        method: "POST",
        body: request,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags dash.v1, dash.v1.SystemService
     * @name CacheResetCreate
     * @summary ResetCache
     * @request POST:/api/cache/reset
     * @secure
     */
    cacheResetCreate: (params: RequestParams = {}) =>
      this.http.request<CacheResetCreateData, HttpzErrorResponse>({
        path: `/api/cache/reset`,
        method: "POST",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags dash.v1, dash.v1.KeyValueStoreService
     * @name KeyValueStoreCreateCreate
     * @summary CreateKeyValueStore
     * @request POST:/api/key-value-store/create
     * @secure
     */
    keyValueStoreCreateCreate: (
      request: ApiDashV1CreateKeyValueStoreRequest,
      params: RequestParams = {},
    ) =>
      this.http.request<KeyValueStoreCreateCreateData, HttpzErrorResponse>({
        path: `/api/key-value-store/create`,
        method: "POST",
        body: request,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags dash.v1, dash.v1.KeyValueStoreService
     * @name KeyValueStoreDeleteDelete
     * @summary DeleteKeyValueStore
     * @request DELETE:/api/key-value-store/delete/{id}
     * @secure
     */
    keyValueStoreDeleteDelete: (id: number, params: RequestParams = {}) =>
      this.http.request<KeyValueStoreDeleteDeleteData, HttpzErrorResponse>({
        path: `/api/key-value-store/delete/${id}`,
        method: "DELETE",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags dash.v1, dash.v1.KeyValueStoreService
     * @name KeyValueStoreDetailDetail
     * @summary GetKeyValueStore
     * @request GET:/api/key-value-store/detail/{id}
     * @secure
     */
    keyValueStoreDetailDetail: (id: number, params: RequestParams = {}) =>
      this.http.request<KeyValueStoreDetailDetailData, HttpzErrorResponse>({
        path: `/api/key-value-store/detail/${id}`,
        method: "GET",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags dash.v1, dash.v1.KeyValueStoreService
     * @name KeyValueStoreListList
     * @summary ListKeyValueStores
     * @request GET:/api/key-value-store/list
     * @secure
     */
    keyValueStoreListList: (
      query?: {
        /** page */
        page?: number;
        /** page_size */
        page_size?: number;
      },
      params: RequestParams = {},
    ) =>
      this.http.request<KeyValueStoreListListData, HttpzErrorResponse>({
        path: `/api/key-value-store/list`,
        method: "GET",
        query: query,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags dash.v1, dash.v1.KeyValueStoreService
     * @name KeyValueStoreUpdateCreate
     * @summary UpdateKeyValueStore
     * @request POST:/api/key-value-store/update
     * @secure
     */
    keyValueStoreUpdateCreate: (
      request: ApiDashV1UpdateKeyValueStoreRequest,
      params: RequestParams = {},
    ) =>
      this.http.request<KeyValueStoreUpdateCreateData, HttpzErrorResponse>({
        path: `/api/key-value-store/update`,
        method: "POST",
        body: request,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description History pages backwards through entries still retained in memory.
     *
     * @tags dash.v1, dash.v1.LogService
     * @name LogsHistoryList
     * @summary History
     * @request GET:/api/logs/history
     * @secure
     */
    logsHistoryList: (
      query?: {
        /** before_seq */
        before_seq?: number;
        /** limit */
        limit?: number;
        /** min_level */
        min_level?: string;
      },
      params: RequestParams = {},
    ) =>
      this.http.request<LogsHistoryListData, HttpzErrorResponse>({
        path: `/api/logs/history`,
        method: "GET",
        query: query,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Tail streams a recent backfill followed by live log entries over SSE., Reconnect with the last stream_id and last_seq received.
     *
     * @tags dash.v1, dash.v1.LogService
     * @name LogsTailList
     * @summary Tail
     * @request GET:/api/logs/tail
     * @secure
     */
    logsTailList: (
      query?: {
        /** stream_id */
        stream_id?: string;
        /** from_seq */
        from_seq?: number;
        /** tail_limit */
        tail_limit?: number;
        /** min_level */
        min_level?: string;
      },
      params: RequestParams = {},
    ) =>
      this.http.request<LogsTailListData, HttpzErrorResponse>({
        path: `/api/logs/tail`,
        method: "GET",
        query: query,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * @description test comment line1, test comment line2, test comment line3
     *
     * @tags shared.v1, shared.v1.TestService
     * @name TestBodyPathTestCreate
     * @summary BodyPathTest
     * @request POST:/api/test/body_path_test
     * @secure
     */
    testBodyPathTestCreate: (
      request: ApiSharedV1BodyPathTestRequestRequest,
      params: RequestParams = {},
    ) =>
      this.http.request<TestBodyPathTestCreateData, HttpzErrorResponse>({
        path: `/api/test/body_path_test`,
        method: "POST",
        body: request,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags shared.v1, shared.v1.TestService
     * @name TestSecondCreate
     * @summary RunTest
     * @request POST:/api/test/{path_test1}/second/{path_test2}
     * @secure
     */
    testSecondCreate: (
      pathTest1: string,
      pathTest2: number,
      query: {
        /** query_test1 */
        query_test1: string;
        /** query_test2 */
        query_test2?: number;
        /** enum_test1 */
        enum_test1?: number[];
      },
      request: ApiSharedV1RunTestRequest,
      params: RequestParams = {},
    ) =>
      this.http.request<TestSecondCreateData, HttpzErrorResponse>({
        path: `/api/test/${pathTest1}/second/${pathTest2}`,
        method: "POST",
        query: query,
        body: request,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags shared.v1, shared.v1.StorageService
     * @name UploadTokenCreate
     * @summary UploadToken
     * @request POST:/api/upload/token
     * @secure
     */
    uploadTokenCreate: (
      request: ApiSharedV1UploadTokenRequest,
      params: RequestParams = {},
    ) =>
      this.http.request<UploadTokenCreateData, HttpzErrorResponse>({
        path: `/api/upload/token`,
        method: "POST",
        body: request,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),
  };
}
