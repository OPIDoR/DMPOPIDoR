# frozen_string_literal: true

require 'jsonpath'

# Query object for fetching plans based on various parameters
class PlansQuery
  SORTABLE_COLUMNS = {
    'title' => 'title',
    'created' => 'created_at',
    'modified' => 'updated_at'
    # 'language' => 'language',
    # 'embargo' => 'embargo_date',
    # 'keyword' => 'keyword'
  }.freeze
  AVAILABLE_LANGUAGES = {
    'eng' => 'en-GB',
    'fra' => 'fr-FR'
  }.freeze
  SORT_DIRECTIONS = %w[asc desc].freeze

  DEFAULT_COUNT = 20
  DEFAULT_SORT_BY = 'created'
  DEFAULT_SORT_DIRECTION = 'desc'

  YES_VALUES = %w[oui yes].freeze
  NO_VALUES = ['non', 'no', 'ne sais pas', 'unknown'].freeze

  def initialize(client, params, id = nil)
    @user = client
    @params = params
    @id = id
  end

  def call
    ids = @user.is_a?(ApiClient) ? plans_for_client : plans_for_user
    plans = JsonPlan.where(plan_id: ids.uniq)
    if @id.present?
      plans.where(plan_id: @id)
    else
      apply_filters(plans)
    end
  end

  # rubocop:disable-next Metrics/AbcSize
  def apply_filters(plans)
    scope = apply_created_before(plans)
    scope = apply_created_after(scope)
    scope = apply_modified_before(scope)
    scope = apply_modified_after(scope)
    scope = apply_languages(scope)
    scope = apply_contact_ids(scope)
    scope = apply_contributor_ids(scope)
    scope = apply_datasets_ids(scope)
    scope = apply_metadata_standard_ids(scope)
    scope = apply_dmp_ids(scope)
    scope = apply_funder_ids(scope)
    scope = apply_grant_ids(scope)
    scope = apply_ethical_issues_exist(scope)
    scope = apply_embargo_before(scope)
    scope = apply_embargo_after(scope)
    scope = apply_limit_offset(scope)

    apply_sorting(scope)
  end

  def apply_created_before(plans)
    return plans unless @params[:created_before].present?

    plans.where('created_at < ?', Time.parse(@params[:created_before]))
  end

  def apply_created_after(plans)
    return plans unless @params[:created_after].present?

    plans.where('created_at > ?', Time.parse(@params[:created_after]))
  end

  def apply_modified_before(plans)
    return plans unless @params[:modified_before].present?

    plans.where('updated_at < ?', Time.parse(@params[:modified_before]))
  end

  def apply_modified_after(plans)
    return plans unless @params[:modified_after].present?

    plans.where('updated_at > ?', Time.parse(@params[:modified_after]))
  end

  def apply_languages(plans)
    return plans unless @params[:languages].present?

    valid_languages = @params[:languages].select { |lang| AVAILABLE_LANGUAGES.key?(lang) }
    return plans if valid_languages.empty?

    conditions = valid_languages.map do |lang|
      "(#{JsonbQueryBuilder.build_conditions(
        [{ field: '$.meta.dmpLanguage', value: lang }],
        operator: 'AND', field: 'data'
      )})"
    end.join(' OR ')
    plans.where(conditions)
  end

  def apply_contact_ids(plans)
    return plans unless @params[:contact_ids].present?

    allowed_contact_ids = @params[:contact_ids].map { |c| JSON.parse(c) }.to_set { |c| [c['type'], c['identifier']] }
    conditions = allowed_contact_ids.map do |type, id|
      "(#{JsonbQueryBuilder.build_conditions(
        [{ field: '$.meta.contact[*].person.idType', value: type },
         { field: '$.meta.contact[*].person.personId', value: id }],
        operator: 'AND', field: 'data'
      )})"
    end.join(' OR ')
    plans.where(conditions)
  end

  def apply_contributor_ids(plans)
    return plans unless @params[:contributor_ids].present?

    allowed_contributor_ids = @params[:contributor_ids].map { |c| JSON.parse(c) }
                                                       .to_set do |c|
      [
        c['type'], c['identifier']
      ]
    end
    conditions = allowed_contributor_ids.map do |type, id|
      "(#{JsonbQueryBuilder.build_conditions(
        [{ field: 'strict $.**.person.idType', value: type }, { field: 'strict $.**.person.personId', value: id }],
        operator: 'AND', field: 'data'
      )})"
    end.join(' OR ')
    plans.where(conditions)
  end

  def apply_datasets_ids(plans)
    return plans unless @params[:datasets_ids].present?

    allowed_datasets_ids = @params[:datasets_ids].map { |c| JSON.parse(c) }.to_set { |c| [c['type'], c['identifier']] }

    conditions = allowed_datasets_ids.map do |type, id|
      "(#{JsonbQueryBuilder.build_conditions(
        [{ field: '$.researchOutput[*].researchOutputDescription.idType', value: type },
         { field: '$.researchOutput[*].researchOutputDescription.datasetId', value: id }],
        operator: 'AND', field: 'data'
      )})"
    end.join(' OR ')
    plans.where(conditions)
  end

  def apply_metadata_standard_ids(plans)
    return plans unless @params[:metadata_standard_ids].present?

    allowed_metadata_standard_ids = @params[:metadata_standard_ids].map { |c| JSON.parse(c) }.to_set do |c|
      [
        c['type'], c['identifier']
      ]
    end
    conditions = allowed_metadata_standard_ids.map do |type, id|
      "(#{JsonbQueryBuilder.build_conditions(
        [{ field: '$.researchOutput[*].documentationQuality.metadataStandard[*].idType', value: type },
         { field: '$.researchOutput[*].documentationQuality.metadataStandard[*].metadataStandardId', value: id }],
        operator: 'AND', field: 'data'
      )})"
    end.join(' OR ')
    plans.where(conditions)
  end

  def apply_dmp_ids(plans)
    return plans unless @params[:dmp_ids].present?

    allowed_dmp_ids = @params[:dmp_ids].map { |c| JSON.parse(c) }.to_set { |c| [c['type'], c['identifier']] }
    conditions = allowed_dmp_ids.map do |type, id|
      "(#{JsonbQueryBuilder.build_conditions(
        [{ field: '$.meta.idType', value: type }, { field: '$.meta.dmpId', value: id }],
        operator: 'AND', field: 'data'
      )})"
    end.join(' OR ')
    plans.where(conditions)
  end

  def apply_funder_ids(plans)
    return plans unless @params[:funder_ids].present?

    allowed_funder_ids = @params[:funder_ids].map { |c| JSON.parse(c) }.to_set { |c| [c['type'], c['identifier']] }
    conditions = allowed_funder_ids.map do |type, id|
      "(#{JsonbQueryBuilder.build_conditions(
        [{ field: '$.project.funding[*].funder.idType', value: type },
         { field: '$.project.funding[*].funder.funderId', value: id }],
        operator: 'AND', field: 'data'
      )})"
    end.join(' OR ')
    plans.where(conditions)
  end

  def apply_grant_ids(plans)
    return plans unless @params[:grant_ids].present?

    allowed_grant_ids = @params[:grant_ids].map { |c| JSON.parse(c) }.to_set { |c| [c['type'], c['identifier']] }
    conditions = allowed_grant_ids.map do |type, id|
      "(#{JsonbQueryBuilder.build_conditions(
        [{ field: '$.project.funding[*].idType', value: type },
         { field: '$.project.funding[*].grantId', value: id }],
        operator: 'AND', field: 'data'
      )})"
    end.join(' OR ')
    plans.where(conditions)
  end

  def apply_ethical_issues_exist(plans)
    raw = @params[:ethical_issues_exist]
    return plans unless raw.present?

    ethical_issues_exist = if YES_VALUES.include?(raw) then YES_VALUES
                           elsif NO_VALUES.include?(raw) then NO_VALUES
                           else raise ActionController::BadRequest, 'ethical_issues_exist invalid'
                           end

    regex = "^(#{ethical_issues_exist.join('|')})$"
    path = "$.researchOutput[*].researchOutputDescription ? (@.hasEthicalIssues like_regex \"#{regex}\" flag \"i\")"

    plans.where('jsonb_path_exists(data, ?::jsonpath)', path)
  end

  def apply_embargo_before(plans)
    plans
  end

  def apply_embargo_after(plans)
    plans
  end

  def apply_limit_offset(plans)
    offset = @params[:offset].to_i
    limit = @params[:limit].to_i.eql?(0) ? DEFAULT_COUNT : @params[:limit].to_i
    plans.drop(offset).take(limit)
  end

  # rubocop:disable-next Metrics/CyclomaticComplexity
  def apply_sorting(plans)
    return plans unless @params[:sort].present?

    sorted_plans = plans
    sort_criteria = @params[:sort].map { |s| s.split(',') }
    sort_criteria.each do |column, direction|
      next unless SORTABLE_COLUMNS.key?(column) && SORT_DIRECTIONS.include?(direction)

      sorted_plans = sorted_plans.sort_by { |plan| plan.send(SORTABLE_COLUMNS[column]) }
      sorted_plans.reverse! if direction == 'desc'
    end
    sorted_plans
  end

  private

  def extract_json_path_data(plan, path)
    JsonPath.on(plan.data, path)
  end

  def plans_for_client
    return [] unless @user.present?

    ids = @user.plans.pluck(:id)
    ids += @user.org.plans.pluck(:id) if @user.org.present?
    ids.uniq
  end

  def plans_for_user
    return [] unless @user.present?

    ids = @user.org.plans.organisationally_visible.pluck(:id)
    ids += @user.plans.pluck(:id)
    ids += @user.org.plans.pluck(:id) if @user.can_org_admin?
    ids.uniq
  end
end
