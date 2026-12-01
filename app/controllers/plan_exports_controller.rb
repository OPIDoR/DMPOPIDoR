# frozen_string_literal: true

# Controller for the Plan Download page
class PlanExportsController < ApplicationController
  after_action :verify_authorized

  include ConditionsHelper

  # rubocop:disable-next Metrics/AbcSize, Metrics/MethodLength
  # rubocop:disable-next Metrics/CyclomaticComplexity, Metrics/PerceivedComplexity
  def show
    JsonPlanJob.perform_now(plan_id: params[:plan_id])

    @plan = Plan.includes(:answers, {
                            research_outputs: :guidance_groups, template: { phases: { sections: :questions } }
                          }).find(params[:plan_id])

    @selected_research_outputs = params[:research_outputs]
    if params[:export_template].present? && !params[:export_template].eql?('standard')
      && !params[:export_template].include?('rda')
      return show_with_export_template(params[:plan_id], params[:export_template],
                                       request.format.symbol.to_s)
    end
    return show_json if request.format.json?

    @options = {}
    @selected_phases = params[:selected_phases]
    if privately_authorized? && export_params[:form].present?
      skip_authorization
      @options[:show_coversheet]         = export_params[:project_details].present?
      @options[:show_sections_questions] = export_params[:question_headings].present?
      @options[:show_unanswered]         = export_params[:unanswered_questions].present?
      @options[:show_custom_sections]    = export_params[:custom_sections].present?
      @options[:show_research_outputs]   = true
      @options[:public_plan]             = false

    elsif publicly_authorized?
      skip_authorization
      @options[:show_coversheet]         = true
      @options[:show_sections_questions] = true
      @options[:show_unanswered]         = true
      @options[:show_custom_sections]    = true
      @options[:show_research_outputs]   = true
      @options[:public_plan]             = true

    else
      raise Pundit::NotAuthorizedError
    end

    # pdf_data is present AND
    # downloading from the download page when having selected every research output OR
    # downloading from the public plans page
    if @plan.pdf_data.present? && (
      (request.format.pdf?
      && @selected_research_outputs
      && @selected_research_outputs.length.eql?(@plan.research_outputs.length))
       || @options[:public_plan]
    )
      return show_generated_pdf
    end

    @hash           = @plan.as_pdf(current_user, @options[:show_coversheet])
    @formatting     = @plan.settings(:export).formatting

    respond_to do |format|
      format.html { show_html }
      format.csv  { show_csv }
      format.text { show_text }
      format.docx { show_docx }
      format.pdf  { show_pdf }
    end
  end

  private

  def show_html
    render html: Export::PlanPdfGenerator.new(
      @plan, current_user, @selected_phases, @selected_research_outputs, @options
    ).html
  end

  def show_csv
    send_data @plan.as_csv(current_user, @options[:show_sections_questions],
                           @options[:show_unanswered],
                           @selected_phase,
                           @options[:show_custom_sections],
                           @options[:show_coversheet],
                           @options[:show_research_outputs]),
              filename: "#{file_name}.csv"
  end

  def show_text
    send_data render_to_string(partial: 'shared/export/plan_txt'),
              filename: "#{file_name}.txt"
  end

  def show_docx
    # Using and optional locals_assign export_format
    render docx: "#{file_name}.docx",
           content: clean_html_for_docx_creation(render_to_string(partial: 'shared/export/plan',
                                                                  locals: { export_format: 'docx' }))
  end

  def show_pdf
    send_data Export::PlanPdfGenerator.new(
      @plan, current_user, @selected_phases, @selected_research_outputs, @options
    ).call,
              filename: "#{file_name}.pdf"
  end

  def show_generated_pdf
    send_data @plan.pdf_data,
              filename: "#{file_name}.pdf"
  end

  def show_json
    skip_authorization

    json_data = fetch_json_data(params[:plan_id], @selected_research_outputs)
    return head :not_found unless json_data

    json_format = params[:export_template] || 'standard'

    if json_format.include?('rda')
      rendered_json = render_to_string(
        "shared/export/madmp_export_templates/#{json_format}/plan",
        locals: { dmp: @plan.json_fragment,
                  selected_research_outputs: @selected_research_outputs || @plan.research_output_ids }
      )
      return send_data rendered_json, filename: "#{file_name}_#{json_format}.json"
    end

    send_data json_data.to_json, filename: "#{file_name}_#{json_format}.json"
  end

  # rubocop:disable-next Metrics/AbcSize
  def show_with_export_template(plan_id, export_template, format)
    skip_authorization

    json_data = fetch_json_data(plan_id, @selected_research_outputs)
    return head :not_found unless json_data

    export_data = ExternalApis::ProteidorService.export(json_data, export_template, format)

    if [200, 201].include?(export_data[:code])
      send_data export_data[:data], filename: "#{file_name}.#{format}"
    else
      flash[:alert] = "#{failure_message(Plan.new, _('export'))} Cause: #{export_data[:error]}"
      redirect_to download_plan_path(id: plan_id)
    end
  end

  def fetch_json_data(plan_id, selected_research_outputs)
    json_plan = JsonPlan.find_by(plan_id:)
    return nil unless json_plan.present?

    json_data = json_plan.data

    return {} unless selected_research_outputs

    json_data['researchOutput'] = json_data['researchOutput'].filter do |ro|
      selected_research_outputs.include?(ro['research_output_id'].to_s)
    end
    json_data
  end

  def file_name
    # Sanitize bad characters and replace spaces with underscores
    ret = @plan.title
    ret = ret.strip.gsub(/\s+/, '_')
    ret = ret.delete('"')
    ret = ActiveStorage::Filename.new(ret).sanitized
    # limit the filename length to 100 chars. Windows systems have a MAX_PATH allowance
    # of 255 characters, so this should provide enough of the title to allow the user
    # to understand which DMP it is and still allow for the file to be saved to a deeply
    # nested directory
    ret[0, 100]
  end

  def publicly_authorized?
    PublicPagePolicy.new(current_user, @plan).plan_organisationally_exportable? ||
      PublicPagePolicy.new(current_user, @plan).plan_export?
  end

  def privately_authorized?
    if current_user.present?
      PlanPolicy.new(current_user, @plan).export?
    else
      false
    end
  end

  def export_params
    params.fetch(:export, {})
          .permit(:form, :project_details, :question_headings, :unanswered_questions,
                  :custom_sections, :research_outputs, :selected_phases,
                  formatting: [:font_face, :font_size, { margin: %i[top right bottom left] }])
  end

  # A method to deal with problematic text combinations
  # in html that break docx creation by htmltoword gem.
  def clean_html_for_docx_creation(html)
    # Replaces single backslash \ with \\ with gsub.
    html.gsub('\\', '\&\&')
  end
end
