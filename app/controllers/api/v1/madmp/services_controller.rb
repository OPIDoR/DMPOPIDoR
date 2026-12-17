# frozen_string_literal: true

require 'jsonpath'

module Api
  module V1
    module Madmp
      # Handles CRUD operations for Services in API V1
      class ServicesController < BaseApiController
        before_action :authorize_request,
                      except: %i[ror orcid loterre metadore codebase_run codebase_share codebase_project_search
                                 proteidor_formats]

        respond_to :json

        # GET /api/v1/service/ror?query=:query&filter=:filter
        def ror
          render json: ExternalApis::RorService.search(
            term: params[:query],
            filters: params[:filter]&.split(',')
          )
        end

        # GET /api/v1/service/orcid?search=:search&rows=:rows
        # :search can be an orcid id or name
        def orcid
          render json: ExternalApis::OrcidService.search(
            term: params[:search],
            rows: params[:rows]
          )
        end

        # GET /api/v1/madmp/services/loterre/{endpoint}[query_parameters]
        # :endpoint Loterre endpoint
        # :query_parameters query parameters
        def loterre
          render json: ExternalApis::LoterreService.request(
            query_params: request.query_parameters,
            params:
          )
        end

        # GET /api/v1/madmp/services/metadore?query=:query
        # :query query (string)
        # e.g: api/v1/madmp/services/metadore?query=10.5281/zenodo.10348077
        def metadore
          render json: ExternalApis::MetadoreService.search(query_params: request.query_parameters)
        end

        # rubocop:disable-next Metrics/AbcSize, Metrics/MethodLength
        # rubocop:disable-next Metrics/PerceivedComplexity, Metrics/CyclomaticComplexity
        def codebase_run
          fragment = MadmpFragment.includes(:madmp_schema).find(params[:fragment_id])
          plan = fragment.plan
          script_name = params[:script_name]
          schema_run = fragment.madmp_schema.extract_run_parameters(script_name:)
          script_params = schema_run['params'] || {}
          script_owner = schema_run['owner'] || nil

          authorize fragment

          # rubocop:disable-next Metrics/BlockLength
          I18n.with_locale plan.template.locale do
            # EXAMPLE DATA
            if Rails.configuration.x.madmp_codebase.mock == true
              plan.add_api_client!(fragment.madmp_schema.api_client) if script_name.downcase.include?('notifyer')

              # file_path = Rails.root.join("engines/madmp_opidor/config/example_data/codebase_example_data.json")
              # response = JSON.load(File.open(file_path))
              # fragment.raw_import(response, fragment.madmp_schema)
              # render json: {
              #   'fragment' => fragment.get_full_fragment(with_ids: true),
              #   'clients' => plan.api_clients.pluck(:name),
              #   'needs_reload' => true
              # }, status: 200
              # return
              render json: {
                'message' => _('Notification has been sent'),
                'clients' => plan.api_clients.pluck(:name),
                'needs_reload' => false
              }, status: 200
              return
            end

            plan.add_api_client!(fragment.madmp_schema.api_client) if script_name.downcase.include?('notifyer')
            begin
              response = fetch_run_data(fragment, script_name, script_owner, body: {
                                          data: fragment.data,
                                          schema: fragment.madmp_schema.schema,
                                          dmp_language: fragment.dmp.locale,
                                          dmp_id: fragment.dmp_id,
                                          research_output_id: fragment.research_output_fragment&.id,
                                          params: script_params.merge({ ro_uuid: fragment.research_output&.uuid })
                                        })

              if response['return_code'].eql?(0)
                if response['data'].empty?
                  render json: {
                    'message' => _('Notification has been sent'),
                    'clients' => plan.api_clients.pluck(:name),
                    'needs_reload' => false
                  }, status: 200
                else
                  fragment.import_with_instructions(response['data'], fragment.madmp_schema)
                  render json: {
                    'fragment' => fragment.get_full_fragment(with_ids: true),
                    'template_name' => fragment.madmp_schema.name,
                    'clients' => plan.api_clients.pluck(:name),
                    'needs_reload' => true
                  }, status: 200
                end
                update_run_log(fragment, script_name)
              else
                # Rails.cache.delete(["codebase_run", fragment.id])
                render json: {
                  'error' => "#{_('An error has occured: ')} #{response['result_message']}"
                }, status: 500
              end
            rescue StandardError => e
              # Rails.cache.delete(["codebase_run", fragment.id])
              render json: {
                'error' => e.message
              }, status: 500
            end
          end
        end

        # rubocop:disable-next Metrics/AbcSize, Metrics/MethodLength
        def codebase_share
          fragment = MadmpFragment.find(params[:fragment_id])
          plan = fragment.plan

          authorize fragment

          api_client = ApiClient.find_by(name: params[:api_client])
          client_reader = ApiClientRole.new(read: true)
          client_role = ApiClientRole.new({
                                            plan_id: plan.id,
                                            access: client_reader.access,
                                            api_client_id: api_client.id
                                          })
          client_role.api_client = api_client
          if !ApiClientRole.exists?(plan: client_role.plan,
                                    api_client:) && client_role.save! && api_client.send_notification
            ::UserMailer.client_sharing_notification(client_role, current_user).deliver_now
          end
          render json: {
            status: 200,
            clients: plan.api_clients.pluck(:name)
          }, status: 200
        rescue StandardError => e
          render json: { status: 500, message: e }, status: 500
        end

        # rubocop:disable-next Metrics/AbcSize, Metrics/MethodLength
        # rubocop:disable-next Metrics/CyclomaticComplexity,Metrics/PerceivedComplexity
        def codebase_project_search
          project_id = params[:project_id]
          fragment = MadmpFragment.includes(:dmp).find(params[:fragment_id])
          plan = fragment.plan
          dmp_fragment = fragment.dmp
          script_name = params[:script_name]

          if params[:api_client].present?
            api_client = ApiClient.find_by(name: params[:api_client])
            client_reader = ApiClientRole.new(read: true)
            client_role = ApiClientRole.new({
                                              plan_id: plan.id,
                                              access: client_reader.access,
                                              api_client_id: api_client.id
                                            })
            client_role.api_client = api_client
            client_role.save! unless ApiClientRole.exists?(plan: client_role.plan, api_client:)
          end

          authorize fragment

          # rubocop:disable-next Metrics/BlockLength
          I18n.with_locale plan.template.locale do
            # EXAMPLE DATA
            if Rails.configuration.x.madmp_codebase.mock == true
              begin
                file_path = Rails.root.join('config/example_data/anr_example_data.json')
                response = JSON.parse(File.open(file_path))
                dmp_fragment.raw_import(response, dmp_fragment.madmp_schema)
                dmp_fragment.update_meta_fragment

                render json: {
                  'fragment' => dmp_fragment.get_full_fragment,
                  'persons' => dmp_fragment.persons.map do |f|
                    {
                      **f.get_full_fragment(with_ids: true),
                      'to_string' => f.to_s
                    }
                  end,
                  'clients' => plan.api_clients.pluck(:name),
                  'message' => _('New data have been added to your plan, please click on the "Reload" button.')
                }, status: 200
              rescue StandardError => e
                # Rails.cache.delete(["codebase_run", fragment.id])
                render json: {
                  'error' => "Internal Server error: #{e.message}"
                }, status: 500
              end
              return
            end

            response = fetch_run_data(fragment, script_name, 'superadmin', body: {
                                        data: { grantId: project_id },
                                        dmp_language: fragment.dmp.locale
                                        # schema: fragment.madmp_schema.schema,
                                        # dmp_id: fragment.dmp_id,
                                        # research_output_id: fragment.research_output_fragment&.id,
                                        # params: params.merge({ ro_uuid: fragment.research_output&.uuid })
                                      })

            if response['return_code'].eql?(0)
              dmp_fragment.raw_import(response['data'], dmp_fragment.madmp_schema)
              dmp_fragment.update_meta_fragment
              render json: {
                'fragment' => dmp_fragment.get_full_fragment(with_ids: true),
                'persons' => dmp_fragment.persons.map do |f|
                  {
                    **f.get_full_fragment(with_ids: true),
                    'to_string' => f.to_s
                  }
                end,
                'clients' => plan.api_clients.pluck(:name),
                'message' => _('Project data have successfully been imported.')
              }, status: 200
              update_run_log(dmp_fragment, script_name)
            else
              # Rails.cache.delete(["codebase_run", fragment.id])
              render json: {
                'error' => "#{_('An error has occured: ')} #{response['result_message']}"
              }, status: 500
            end
          rescue StandardError => e
            # Rails.cache.delete(["codebase_run", fragment.id])
            render json: {
              'error' => "Internal Server error: #{e.message}"
            }, status: 500
          end
        end

        # GET /api/v1/madmp/services/proteidor/formats
        def proteidor_formats
          render json: ExternalApis::ProteidorService.formats(params[:context])
        end

        private

        def fetch_run_data(fragment, script_name, script_owner = 'superadmin', body: {})
          return {} unless fragment.present? && script_name.present?

          ExternalApis::MadmpCodebaseService.run(script_name, script_owner, body:)
        end

        def update_run_log(fragment, script_name)
          runned_scripts = fragment.additional_info['runned_scripts'] || {}
          runned_scripts[script_name] = Time.now
          fragment.additional_info = fragment.additional_info.merge(
            'runned_scripts' => runned_scripts
          )
          fragment.save
        end
      end
    end
  end
end
