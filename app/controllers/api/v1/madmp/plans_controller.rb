# frozen_string_literal: true

module Api
  module V1
    module Madmp
      # Handles CRUD operations for MadmpSchemas in API V1
      class PlansController < BaseApiController
        respond_to :json
        before_action :authorize_request, except: %i[public]
        include MadmpExportHelper
        include ErrorHelper

        # GET /api/v1/madmp/plans/:id(/research_outputs/:uuid)
        # GET /api/v1/madmp/plans/research_outputs/:uuid
        # rubocop:disable-next Metrics/AbcSize, Metrics/MethodLength
        def show
          if params[:id].present?
            plan = Api::V1::PlansPolicy::Scope.new(client, Plan).resolve.find(params[:id])
            selected_research_outputs = plan.research_output_ids
          else
            plan = Plan.joins(:research_outputs)
                       .where(research_outputs: { uuid: params[:uuid] }).first
            plan.add_api_client!(client) if client.is_a?(ApiClient)
            selected_research_outputs = plan.research_outputs.where(uuid: params[:uuid]).pluck(:id)
          end

          plan_fragment = plan.json_fragment
          export_format = params[:export_format] || 'standard'
          if export_format.eql?('pdf')
            show_pdf(plan, selected_research_outputs)
          else
            respond_to do |format|
              format.json do
                if export_format.include?('rda')
                  render "shared/export/madmp_export_templates/#{export_format}/plan", locals: {
                    dmp: plan_fragment, selected_research_outputs:
                  }
                else
                  render 'shared/export/madmp_export_templates/default/plan', locals: {
                    dmp: plan_fragment, selected_research_outputs:
                  }
                end
              end
            end
          end
        rescue ActiveRecord::RecordNotFound
          render_error(errors: [_('Plan not found')], status: :not_found)
        end

        # rubocop:disable Metrics/AbcSize,Metrics/CyclomaticComplexity
        # rubocop:disable-next Metrics/MethodLength,Metrics/PerceivedComplexity
        def public
          page = (params[:page] || 1).to_i
          size = (params[:size] || 10).to_i
          order_params = {
            'updated_at' => (params[:order].to_s.downcase.presence || 'desc').to_sym
          }

          return bad_request(_('Invalid page (must be >= 1)')) if page < 1
          return bad_request(_('Invalid size (must be between 1 and 1000)')) if size < 1 || size > 1000

          offset = (page - 1) * size

          plans = Plan.where(visibility: Plan.visibilities[:publicly_visible])
                      .where.not(visibility: Plan.visibilities[:is_test])
                      .order(order_params)
                      .limit(size)
                      .offset(offset)
                      .map { |plan| plan.json_fragment.get_full_fragment }

          total_items = plans.length
          total_pages = (total_items.to_f / size).ceil

          return bad_request(_("Invalid page (must be <= #{total_pages})")) if page > total_pages

          render json: { status: 200, message: _('Publicly plans'), data: plans, pageInfo: {
            total: total_items,
            totalPages: total_pages,
            page: page,
            size: size
          } }, status: :ok
        end
        # rubocop:enable Metrics/AbcSize,Metrics/CyclomaticComplexity

        # POST /api/v1/madmp/plans/import
        # rubocop:disable-next Metrics/AbcSize,Metrics/MethodLength
        def import
          return forbidden(_('You are not allowed to create plan')) unless Api::V0::PlansPolicy.new(client,
                                                                                                    Plan).create?

          body = request.body.read
          json = JSON.parse(body)

          file = Tempfile.new(['plan', '.json'])
          file.write(json['data'].to_json)
          file.rewind

          plan = Plan.new

          begin
            plan_importer = Import::Plan.new
            data = plan_importer.import(plan, {
                                          locale: params[:locale],
                                          context: params[:context],
                                          format: params[:import_format],
                                          json_file: file
                                        }, determine_owner(client: client, dmp: json['data']))

            render json: { status: 201, message: _('Plan imported successfully'), data: data }, status: :created
          rescue IOError
            bad_request(_('Unvalid file'))
          rescue JSON::ParserError
            bad_request(_('File should contain JSON'))
          rescue StandardError => e
            Rails.logger.error e.backtrace
            bad_request("#{_('An error has occured: ')} #{e.message}")
          end
        end

        # Get the Plan's owner
        def determine_owner(client:, dmp:)
          if client.is_a?(User)
            client
          else
            contact = dmp.dig('meta', 'contact', 0, 'person')
            user = User.find_by(email: contact['mbox'])
            return user if user.present?

            org = client.org || Org.find_by(name: 'PLEASE CHOOSE AN ORGANISATION IN YOUR PROFILE')
            User.invite!({ email: contact['mbox'],
                           firstname: contact['firstName'],
                           surname: contact['lastName'],
                           org: }, User.first) # invite! needs a User, put the SuperAdmin as the inviter
          end
        end

        private

        def select_research_output(plan_fragment, _selected_research_outputs)
          plan_fragment.data['researchOutput'] = plan_fragment.data['researchOutput'].select do |r|
            r == { 'dbid' => research_output_id }
          end
          plan_fragment
        end

        def show_pdf(plan, selected_research_outputs)
          pdf_data = if plan.pdf_data.present?
                       plan.pdf_data
                     else
                       Export::PlanPdfGenerator.new(plan, client, nil, selected_research_outputs,
                                                    generate_options(plan)).call
                     end
          send_data pdf_data, filename: 'export.pdf'
        end

        def generate_options(plan)
          options = {}
          options[:show_coversheet]         = true
          options[:show_sections_questions] = true
          options[:show_unanswered]         = true
          options[:show_custom_sections]    = true
          options[:show_research_outputs]   = true
          options[:public_plan] = (plan.publicly_visible? || false)
          options
        end

        def query_params
          params.permit(:mode, research_outputs: [])
        end
      end
    end
  end
end
